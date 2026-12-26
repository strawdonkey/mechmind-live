"""Synthetic workshop and repeatable scenarios. No recording or actuator calls."""


def workshop():
    locations = {
        "grind": {"area": "ute"}, "gard": {"area": "ute"},
        "port1_ute": {"area": "ute"}, "port1_inne": {"area": "inne"},
        "port2_ute": {"area": "ute"}, "port2_inne": {"area": "inne"},
        "hall": {"area": "inne"}, "lyft1": {"area": "inne"},
    }
    cameras = {}

    def add(name, location, *tags):
        cameras[name] = {"tags": list(tags), "zones": {"passage": location}}

    add("cam01", "grind", "ute", "grind", "lpr")
    add("cam02", "port1_ute", "ute", "port", "lpr")
    add("cam03", "port2_ute", "ute", "port", "lpr")
    add("cam04", "gard", "ute", "oversikt")
    add("cam05", "port1_inne", "inne", "port", "bekraftelse")
    add("cam06", "port1_inne", "inne", "port", "bekraftelse")
    add("cam07", "hall", "inne", "oversikt")
    add("cam08", "lyft1", "inne", "lyft")
    add("cam09", "port2_inne", "inne", "port")
    routes = []
    for a, b, low, high in [
        ("grind", "gard", 2, 180), ("gard", "port1_ute", 1, 1800),
        ("port1_ute", "port1_inne", 1, 30), ("port1_inne", "hall", 1, 120),
        ("hall", "lyft1", 1, 3600), ("hall", "port2_inne", 1, 120),
        ("port2_inne", "port2_ute", 1, 30), ("port2_ute", "gard", 1, 1800),
    ]:
        routes.extend([[a, b, low, high], [b, a, low, high]])
    return {"locations": locations, "cameras": cameras, "routes": routes, "simulation": [
        [0, "cam02", "passage", "ABC123"], [3, "cam05", "passage", "ABC123"],
        [4, "cam06", "passage", "ABC123"], [8, "cam01", "passage", "ABC123"]
    ]}


# Seconds from start, camera number, optional plate.
SCENARIOS = {
    "Port 1 · två bekräftelser": [(0, 2), (3, 5), (4, 6)],
    "Otillåtet hopp till grind": [(0, 2), (3, 5), (4, 6), (7, 1)],
    "Helt besök · ut via port 2": [
        (0, 1), (6, 4), (13, 2), (18, 5), (19, 6), (25, 7), (35, 8),
        (120, 7), (126, 9), (130, 3), (138, 4), (148, 1)
    ],
    "Två bilar samtidigt": [(0, 2), (1, 2, "TST12X"), (3, 5, "TST12X"),
                             (4, 5), (5, 6), (6, 6, "TST12X")],
    "För sen bekräftelse": [(0, 2), (45, 5)],
    "Backar ut genom port 1": [(0, 2), (3, 5), (4, 6), (12, 2)],
    "Oläslig skylt": [(0, 2), (3, 5, "")],
    "Fördröjt meddelande": [(0, 2), (4, 5), (2, 1)],
}
DEFAULT = next(iter(SCENARIOS))


def packet(step, index, start):
    sec, camera, *plates = step
    plate = plates[0] if plates else "ABC123"
    return {"type": "update", "after": {
        "camera": f"cam{camera:02d}", "current_zones": ["passage"],
        "id": f"sim-{start}-{index}", "label": "car", "frame_time": start + sec,
        "recognized_license_plate": plate, "recognized_license_plate_score": .97
    }}
