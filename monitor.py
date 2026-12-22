import json, os, sys, urllib.request as net, uuid
import oci
from oci.core import models as m

E = os.environ
REG = "sa-santiago-1"
NAME = "FERSAU-CLOUD-01"
SHAPE = "VM.Standard.A1.Flex"
PANEL = "https://fersau-cloud-monitor.fullertonchile.workers.dev/status"


def send(url, key, data):
    req = net.Request(
        url,
        data.encode(),
        {
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json" if url != PANEL else "text/plain",
            "User-Agent": "FersauMonitor",
        },
    )
    with net.urlopen(req, timeout=15) as r:
        return r.status


def lock():
    repo = E["GITHUB_REPOSITORY"]
    if repo.lower() != "manuelfersau-dotcom/fersau-cloud-monitor":
        raise ValueError()
    url = "https://api.github.com/repos/" + repo + "/git/refs"
    payload = json.dumps(dict(ref="refs/tags/fersau-solicitud-v1", sha=E["GITHUB_SHA"]))
    if send(url, E["GH_TOKEN"], payload) != 201:
        raise RuntimeError()


def notify_center():
    if E.get("GITHUB_ACTIONS") != "true" or not all(E.get(k) for k in ("TG_TOKEN", "TG_CHAT", "WRITE_KEY")):
        return
    endpoint = PANEL.removesuffix("/status") + "/center-events"
    headers = {"Authorization": "Bearer " + E["WRITE_KEY"], "User-Agent": "FersauMonitor"}
    try:
        with net.urlopen(net.Request(endpoint, b"", headers), timeout=8) as response:
            batch = json.load(response)
        if not batch.get("lines"):
            return
        message = "FerSau Control Center\n" + "\n".join(batch["lines"])
        request = net.Request(
            "https://api.telegram.org/bot" + E["TG_TOKEN"] + "/sendMessage",
            json.dumps({"chat_id": E["TG_CHAT"], "text": message}).encode(),
            {"Content-Type": "application/json"},
        )
        with net.urlopen(request, timeout=8) as response:
            if not json.load(response).get("ok"):
                raise RuntimeError()
        headers["X-Confirm"] = "1"
        with net.urlopen(net.Request(endpoint, batch["key"].encode(), headers), timeout=8) as response:
            if not json.load(response).get("ok"):
                raise RuntimeError()
        print("Control Center · avisos entregados")
    except Exception as err:
        print("Control Center · entrega pendiente", type(err).__name__)


def report(state):
    messages = dict(
        WAIT="Sin capacidad en Santiago.",
        READY="Capacidad disponible. Modo consulta.",
        LIMIT="Revisa el uso de las cuotas.",
        STOP="Revisión manual necesaria. Comprueba la consola de Oracle.",
        LOCKED="Hay un bloqueo previo. Verifica las solicitudes antes de continuar.",
        ACCEPTED="Oracle aceptó la solicitud. Arranque pendiente.",
        RUNNING="Servidor en ejecución.",
        EXISTS="Instancia detectada. Creación omitida.",
        ERROR="Falló una comprobación. Revisa GitHub Actions.",
    )
    print(state, flush=True)
    with open(E.get("GITHUB_STEP_SUMMARY", os.devnull), "a") as f:
        print("### FERSAU-CLOUD-01 · " + messages[state], file=f)
    tg = bool(E.get("TG_TOKEN") and E.get("TG_CHAT"))
    notify = state in ("READY", "ACCEPTED", "RUNNING", "STOP", "ERROR")
    try:
        req = net.Request(
            PANEL,
            state.encode(),
            {
                "Authorization": "Bearer " + E["WRITE_KEY"],
                "Content-Type": "text/plain",
                "User-Agent": "FersauMonitor",
                "X-Auto": str(int(E.get("AUTO") == "YES")),
                "X-Telegram": str(int(tg)),
            },
        )
        with net.urlopen(req, timeout=15) as r:
            notify = json.load(r)["notify"] is True
    except Exception as exc:
        print("Aviso: panel sin actualizar", type(exc).__name__, getattr(exc, "code", ""))
    if tg and notify:
        try:
            text = NAME + " · " + messages[state] + "\nSantiago · A1 · 2 OCPU · 12 GB"
            req = net.Request(
                "https://api.telegram.org/bot" + E["TG_TOKEN"] + "/sendMessage",
                json.dumps(dict(chat_id=E["TG_CHAT"], text=text)).encode(),
                {"Content-Type": "application/json"},
            )
            with net.urlopen(req, timeout=10) as r:
                if not json.load(r)["ok"]:
                    raise ValueError()
        except Exception:
            print("Aviso: Telegram sin actualizar")
            sys.exit(1)


def fits(service, q, minimum):
    if q.available is None or q.available < minimum or q.used is None:
        return False
    if service == "block-storage":
        return 0 <= q.used <= 200 - minimum
    return q.used == 0


def audit(c, limits, s):
    root = s["tenancy"]
    for service, key in [
        ("block-storage", "total-free-storage-gb-regional"),
        ("compute", "standard-a1-core-regional-count"),
        ("compute", "standard-a1-memory-regional-count"),
    ]:
        try:
            q = limits.get_resource_availability(service, key, root).data
            print(key, "uso", q.used, "disponible", q.available)
        except Exception as e:
            print(key, "sin datos", getattr(e, "status", None))
    shape = "VM.Standard.E2.1.Micro"
    try:
        spec = m.CreateCapacityReportShapeAvailabilityDetails(instance_shape=shape)
        result = c.create_compute_capacity_report(m.CreateComputeCapacityReportDetails(
            compartment_id=root, availability_domain=s["ad"], shape_availabilities=[spec]
        )).data.shape_availabilities
        status = next(x.availability_status for x in result if x.instance_shape == shape)
        print(shape, status)
    except Exception as e:
        print(shape, "sin datos", getattr(e, "status", None), getattr(e, "code", None))
        return
    if status == "AVAILABLE" and E.get("TG_TOKEN") and E.get("TG_CHAT"):
        try:
            req = net.Request(
                "https://api.telegram.org/bot" + E["TG_TOKEN"] + "/sendMessage",
                json.dumps(dict(chat_id=E["TG_CHAT"], text=(
                    "FERSAU · Santiago · Oracle informa capacidad AMD Micro. "
                    "Cupo sin reservar. Verifica disponibilidad y cuota gratuita "
                    "antes de crear la máquina. La búsqueda A1 continúa."
                ))).encode(),
                {"Content-Type": "application/json"},
            )
            with net.urlopen(req, timeout=10) as response:
                if not json.load(response)["ok"]:
                    raise ValueError()
        except Exception:
            print("Aviso: no se pudo enviar la alerta AMD")


def stopped(reason):
    print("Control detenido:", reason, flush=True)
    return "STOP"


def run(c, limits, settings, auto):
    root = settings["tenancy"]
    ad = settings["ad"]
    if not ad.endswith(":SA-SANTIAGO-1-AD-1"):
        return stopped("dominio inesperado")

    def existing():
        return [
            i
            for i in oci.pagination.list_call_get_all_results(
                c.list_instances, root, display_name=NAME
            ).data
            if i.lifecycle_state != "TERMINATED"
        ]

    found = existing()
    if found:
        return (
            "RUNNING"
            if len(found) == 1 and found[0].lifecycle_state == "RUNNING"
            else "EXISTS"
        )
    spec = m.CreateCapacityReportShapeAvailabilityDetails(
        instance_shape=SHAPE,
        instance_shape_config=m.CapacityReportInstanceShapeConfig(
            ocpus=2, memory_in_gbs=12
        ),
    )
    res = c.create_compute_capacity_report(
        m.CreateComputeCapacityReportDetails(
            compartment_id=root, availability_domain=ad, shape_availabilities=[spec]
        )
    ).data.shape_availabilities
    if len(res) != 1 or res[0].instance_shape != SHAPE:
        return stopped("respuesta de capacidad ambigua")
    status = res[0].availability_status
    if status == "OUT_OF_HOST_CAPACITY":
        return "WAIT"
    if status != "AVAILABLE":
        return stopped("estado de capacidad desconocido")
    if not auto:
        return "READY"
    for service, k, minimum in [
        ("compute", "standard-a1-core-regional-count", 2),
        ("compute", "standard-a1-memory-regional-count", 12),
        ("block-storage", "total-free-storage-gb-regional", 80),
    ]:
        q = limits.get_resource_availability(service, k, root).data
        if not fits(service, q, minimum):
            print("Cuota insuficiente:", k, "mínimo", minimum)
            return "LIMIT"
    image = c.get_image(settings["image"]).data
    if image.lifecycle_state != "AVAILABLE" or not image.display_name.startswith(
        "Canonical-Ubuntu-24.04-aarch64-"
    ):
        return stopped("imagen no aprobada")
    if existing():
        return "EXISTS"
    details = m.LaunchInstanceDetails(
        compartment_id=root,
        availability_domain=ad,
        display_name=NAME,
        shape=SHAPE,
        shape_config=m.LaunchInstanceShapeConfigDetails(ocpus=2, memory_in_gbs=12),
        source_details=m.InstanceSourceViaImageDetails(
            image_id=settings["image"], boot_volume_size_in_gbs=80
        ),
        create_vnic_details=m.CreateVnicDetails(
            subnet_id=settings["subnet"], assign_public_ip=False
        ),
        metadata={"ssh_authorized_keys": settings["ssh"]},
    )
    try:
        lock()
    except net.HTTPError as err:
        if err.code in (409, 422):
            return "LOCKED"
        raise
    try:
        c.launch_instance(
            details,
            opc_retry_token=str(uuid.uuid4()),
            retry_strategy=oci.retry.NoneRetryStrategy(),
        )
    except oci.exceptions.ServiceError as err:
        print("Solicitud OCI", err.status, err.code)
        return stopped("rechazo del servicio OCI")
    except Exception:
        return stopped("resultado de creación incierto, verificar antes de reintentar")
    return "ACCEPTED"


if __name__ == "__main__":
    if not E.get("OCI_SETTINGS"):
        print("Pendiente de configuración")
        sys.exit()
    try:
        s = json.loads(E["OCI_SETTINGS"])
        cfg = dict(
            user=s["user"],
            fingerprint=s["fingerprint"],
            tenancy=s["tenancy"],
            region=REG,
            key_content=E["OCI_API_KEY"],
        )
        state = run(
            oci.core.ComputeClient(cfg),
            oci.limits.LimitsClient(cfg),
            s,
            E.get("AUTO") == "YES",
        )
    except oci.exceptions.ServiceError as err:
        print("OCI", err.status, err.code)
        state = "ERROR"
    except Exception as err:
        print(type(err).__name__)
        state = "ERROR"
    report(state)
    notify_center()
    if state == "WAIT" and (E.get("GITHUB_ACTIONS") == "true" or E.get("AUDIT") == "YES"):
        audit(oci.core.ComputeClient(cfg), oci.limits.LimitsClient(cfg), s)
    sys.exit(int(state in ("STOP", "LIMIT", "ERROR", "LOCKED")))
