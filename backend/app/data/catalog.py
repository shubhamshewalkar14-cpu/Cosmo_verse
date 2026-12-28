"""Curated backend reference datasets & offline AI fallback knowledge."""

CELESTIAL_OBJECTS = [
    {"id": "sun", "name": "Sun", "type": "star", "diameterKm": 1392700, "gravityMs2": 274.0, "meanTempC": 5505, "distanceAU": 0.0, "source": "NASA NSSDC"},
    {"id": "mercury", "name": "Mercury", "type": "planet", "diameterKm": 4879, "gravityMs2": 3.7, "meanTempC": 167, "distanceAU": 0.387, "source": "NASA Planetary Fact Sheet"},
    {"id": "venus", "name": "Venus", "type": "planet", "diameterKm": 12104, "gravityMs2": 8.87, "meanTempC": 464, "distanceAU": 0.723, "source": "NASA Planetary Fact Sheet"},
    {"id": "earth", "name": "Earth", "type": "planet", "diameterKm": 12742, "gravityMs2": 9.80665, "meanTempC": 15, "distanceAU": 1.0, "source": "NASA Planetary Fact Sheet"},
    {"id": "mars", "name": "Mars", "type": "planet", "diameterKm": 6779, "gravityMs2": 3.72, "meanTempC": -65, "distanceAU": 1.524, "source": "NASA Planetary Fact Sheet"},
    {"id": "jupiter", "name": "Jupiter", "type": "planet", "diameterKm": 139820, "gravityMs2": 24.79, "meanTempC": -110, "distanceAU": 5.204, "source": "NASA/JPL"},
    {"id": "saturn", "name": "Saturn", "type": "planet", "diameterKm": 116460, "gravityMs2": 10.44, "meanTempC": -140, "distanceAU": 9.583, "source": "NASA/JPL"},
    {"id": "uranus", "name": "Uranus", "type": "planet", "diameterKm": 50724, "gravityMs2": 8.69, "meanTempC": -195, "distanceAU": 19.201, "source": "NASA/JPL"},
    {"id": "neptune", "name": "Neptune", "type": "planet", "diameterKm": 49244, "gravityMs2": 11.15, "meanTempC": -200, "distanceAU": 30.047, "source": "NASA/JPL"},
    {"id": "pluto", "name": "Pluto", "type": "dwarf-planet", "diameterKm": 2376.6, "gravityMs2": 0.62, "meanTempC": -229, "distanceAU": 39.482, "source": "NASA Pluto Fact Sheet"},
]

MISSIONS = [
    {"id": "apollo-11", "name": "Apollo 11", "agency": "NASA", "launchDate": "1969-07-16", "status": "Completed"},
    {"id": "voyager-1", "name": "Voyager 1", "agency": "NASA / JPL", "launchDate": "1977-09-05", "status": "Active – Interstellar Space"},
    {"id": "voyager-2", "name": "Voyager 2", "agency": "NASA / JPL", "launchDate": "1977-08-20", "status": "Active – Interstellar Space"},
    {"id": "chandrayaan-1", "name": "Chandrayaan-1", "agency": "ISRO", "launchDate": "2008-10-22", "status": "Completed"},
    {"id": "mangalyaan", "name": "Mangalyaan (MOM)", "agency": "ISRO", "launchDate": "2013-11-05", "status": "Completed (2022)"},
    {"id": "chandrayaan-3", "name": "Chandrayaan-3", "agency": "ISRO", "launchDate": "2023-07-14", "status": "Completed Primary Surface Mission"},
    {"id": "aditya-l1", "name": "Aditya-L1", "agency": "ISRO", "launchDate": "2023-09-02", "status": "Active – Sun-Earth L1"},
    {"id": "jwst", "name": "James Webb Space Telescope", "agency": "NASA / ESA / CSA", "launchDate": "2021-12-25", "status": "Active – Sun-Earth L2"},
    {"id": "hubble", "name": "Hubble Space Telescope", "agency": "NASA / ESA", "launchDate": "1990-04-24", "status": "Active – LEO"},
    {"id": "perseverance", "name": "Mars Perseverance Rover", "agency": "NASA / JPL", "launchDate": "2020-07-30", "status": "Active – Jezero Crater"},
    {"id": "parker", "name": "Parker Solar Probe", "agency": "NASA / APL", "launchDate": "2018-08-12", "status": "Active – Inner Heliosphere"},
    {"id": "artemis", "name": "Artemis Program", "agency": "NASA / ESA / Partners", "launchDate": "2022-11-16", "status": "Active"},
]

EVENTS = [
    {"id": "quadrantids", "title": "Quadrantids Meteor Shower", "category": "meteor-shower", "dateLabel": "Annual Peak: Jan 3–4", "provenance": "HISTORICAL"},
    {"id": "perseids", "title": "Perseids Meteor Shower", "category": "meteor-shower", "dateLabel": "Annual Peak: Aug 12–13", "provenance": "HISTORICAL"},
    {"id": "geminids", "title": "Geminids Meteor Shower", "category": "meteor-shower", "dateLabel": "Annual Peak: Dec 13–14", "provenance": "HISTORICAL"},
    {"id": "apophis-2029", "title": "Asteroid 99942 Apophis Earth Flyby", "category": "neo", "dateLabel": "April 13, 2029 (JPL Tracked)", "provenance": "ESTIMATE"},
]

FALLBACK_SATELLITES = [
    {
        "id": "iss",
        "name": "ISS (ZARYA)",
        "noradId": "25544",
        "category": "station",
        "operator": "International",
        "tleLine1": "1 25544U 98067A   25015.51234567  .00016717  00000-0  30152-3 0  9995",
        "tleLine2": "2 25544  51.6416 142.3456 0006789 215.1234 144.9876 15.49812345491234",
        "epochIso": "2025-01-15T12:17:46.665888Z",
        "description": "Low Earth orbit research station.",
        "provenance": "OFFLINE",
        "source": "Bundled demonstration elements",
    },
    {
        "id": "hubble",
        "name": "HST (Hubble Space Telescope)",
        "noradId": "20580",
        "category": "telescope",
        "operator": "NASA / ESA",
        "tleLine1": "1 20580U 90037B   25015.41000000  .00002150  00000-0  10234-3 0  9992",
        "tleLine2": "2 20580  28.4698  82.1234 0002850 112.4567 247.7890 15.09234567890123",
        "epochIso": "2025-01-15T09:50:24Z",
        "description": "Optical/UV space observatory.",
        "provenance": "OFFLINE",
        "source": "Bundled demonstration elements",
    },
]

FALLBACK_NEO = [
    {
        "id": "99942",
        "name": "99942 Apophis",
        "estimatedDiameterMeters": {"min": 310, "max": 370},
        "relativeVelocityKms": 7.42,
        "missDistanceKm": 31600,
        "closeApproachDate": "2029-04-13",
        "isPotentiallyHazardous": False,
        "provenance": "ESTIMATE",
        "source": "NASA JPL CNEOS Reference",
    }
]


def offline_assistant_reply(message: str, context: str = "") -> str:
    q = message.lower()
    for obj in CELESTIAL_OBJECTS:
        if obj["id"] in q or obj["name"].lower() in q:
            return (
                f"**{obj['name']}** ({obj['type'].title()}) — Diameter: {obj['diameterKm']:,} km, "
                f"Surface gravity: {obj['gravityMs2']} m/s², Mean temperature: {obj['meanTempC']} °C, "
                f"Distance: {obj['distanceAU']} AU. *(Source: {obj['source']} · Offline Knowledge Mode)*"
            )
    if "black hole" in q or "schwarzschild" in q:
        return (
            "A black hole’s **Schwarzschild radius** is given by `r_s = 2GM / c²`. "
            "Inside this horizon escape velocity exceeds light speed. *(Offline Knowledge Mode)*"
        )
    if "chandrayaan" in q or "isro" in q or "aditya" in q:
        return (
            "ISRO’s deep-space milestones include **Chandrayaan-1** (lunar water signatures), "
            "**Mangalyaan** (Mars orbit on maiden attempt), **Chandrayaan-3** (first lunar south-pole soft landing), "
            "and **Aditya-L1** (solar observatory at Sun–Earth L1). *(Offline Knowledge Mode)*"
        )
    ctx_note = f" while exploring **{context}**" if context else ""
    return (
        f"Cosmo AI backend is running in **Offline Knowledge Mode**{ctx_note} because `GEMINI_API_KEY` is not set. "
        "Ask about any planet, black holes, orbital mechanics, or space missions (NASA/ISRO/ESA)."
    )
