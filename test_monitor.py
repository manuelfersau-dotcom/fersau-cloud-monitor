import unittest
from unittest.mock import Mock, patch
from types import SimpleNamespace as N
import monitor as m


class Tests(unittest.TestCase):
    def setUp(self):
        self.c = Mock()
        self.l = Mock()
        self.q = N(available=200, used=0)
        self.l.get_resource_availability.return_value.data = self.q
        self.s = dict(
            tenancy="root",
            ad="a:SA-SANTIAGO-1-AD-1",
            image="im",
            subnet="net",
            ssh="pub",
        )
        self.a = N(instance_shape=m.SHAPE, availability_status="AVAILABLE")
        self.c.create_compute_capacity_report.return_value.data.shape_availabilities = [
            self.a
        ]
        self.c.get_image.return_value.data = N(
            lifecycle_state="AVAILABLE",
            display_name="Canonical-Ubuntu-24.04-aarch64-demo",
        )
        self.vms = []
        for key, target in [
            ("guard", "monitor.lock"),
            ("listing", "monitor.oci.pagination.list_call_get_all_results"),
        ]:
            p = patch(target)
            setattr(self, key, p.start())
            self.addCleanup(p.stop)
        self.listing.return_value.data = self.vms

    def check(self, state, auto=True):
        self.assertEqual(m.run(self.c, self.l, self.s, auto), state)
        if state != "ACCEPTED":
            self.c.launch_instance.assert_not_called()

    def test_wait(self):
        self.a.availability_status = "OUT_OF_HOST_CAPACITY"
        self.check("WAIT")

    def test_quota(self):
        self.q.used = 1
        self.check("LIMIT")

    def test_exists(self):
        self.vms.append(N(lifecycle_state="PROVISIONING"))
        self.check("EXISTS")

    def test_read(self):
        self.check("READY", False)

    def test_create(self):
        self.check("ACCEPTED")
        self.guard.assert_called_once()
        d = self.c.launch_instance.call_args.args[0]
        self.assertEqual(
            (
                d.shape_config.ocpus,
                d.shape_config.memory_in_gbs,
                d.source_details.boot_volume_size_in_gbs,
                d.create_vnic_details.assign_public_ip,
            ),
            (2, 12, 80, False),
        )

    def test_lock(self):
        self.guard.side_effect = RuntimeError
        with self.assertRaises(RuntimeError):
            m.run(self.c, self.l, self.s, True)
        self.c.launch_instance.assert_not_called()

    def test_uncertain(self):
        self.c.launch_instance.side_effect = TimeoutError
        self.assertEqual(m.run(self.c, self.l, self.s, True), "STOP")
        self.assertEqual(self.c.launch_instance.call_count, 1)

    def test_ambiguous(self):
        self.a.availability_status = "UNKNOWN"
        self.check("STOP")

    def test_race(self):
        self.listing.side_effect = [
            N(data=[]),
            N(data=[N(lifecycle_state="PROVISIONING")]),
        ]
        self.check("EXISTS")

    def test_tag(self):
        self.guard.side_effect = m.net.HTTPError("url", 422, "exists", {}, None)
        self.check("LOCKED")

    def test_image(self):
        self.c.get_image.return_value.data.lifecycle_state = "DISABLED"
        self.check("STOP")

    @patch.dict(m.E, dict(TG_TOKEN="fake", TG_CHAT="1", WRITE_KEY="fake"))
    @patch("monitor.net.urlopen")
    def test_telegram(self, url):
        import io

        url.side_effect = [
            io.BytesIO(b'{"notify":true}'),
            io.BytesIO(b'{"ok":true}'),
            io.BytesIO(b'{"notify":false}'),
        ]
        m.report("READY")
        m.report("READY")
        self.assertEqual(url.call_count, 3)


    @patch("builtins.print")
    def test_capacity_reason(self, log):
        self.a.availability_status = "UNKNOWN"
        self.check("STOP")
        log.assert_called_with("Control detenido:", "estado de capacidad desconocido", flush=True)

    @patch("builtins.print")
    def test_uncertain_no_retry(self, log):
        self.c.launch_instance.side_effect = TimeoutError
        self.assertEqual(m.run(self.c, self.l, self.s, True), "STOP")
        self.c.launch_instance.assert_called_once()
        self.assertIn("incierto", log.call_args.args[1])
