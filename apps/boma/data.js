// Made by scripts/build_demo.py from Boma's own tables. Don't edit by hand.
export default {
 "DEVICES": [
  {
   "id": "person.amina",
   "name": "Amina",
   "kind": "person",
   "state": "not_home",
   "room": null,
   "floor": null,
   "device_class": null,
   "details": {}
  },
  {
   "id": "sun.sun",
   "name": "Sun",
   "kind": "sun",
   "state": "above_horizon",
   "room": null,
   "floor": null,
   "device_class": null,
   "details": {}
  },
  {
   "id": "light.hall",
   "name": "Hall light",
   "kind": "light",
   "state": "off",
   "room": "Hall",
   "floor": "Downstairs",
   "device_class": null,
   "details": {
    "can": [
     "brightness"
    ],
    "brightness_percent": 100
   }
  },
  {
   "id": "lock.front_door",
   "name": "Front door",
   "kind": "lock",
   "state": "locked",
   "room": "Hall",
   "floor": "Downstairs",
   "device_class": null,
   "details": {}
  },
  {
   "id": "binary_sensor.hall_motion",
   "name": "Hall motion",
   "kind": "binary_sensor",
   "state": "off",
   "room": "Hall",
   "floor": "Downstairs",
   "device_class": "motion",
   "details": {}
  },
  {
   "id": "light.lounge",
   "name": "Lounge lamp",
   "kind": "light",
   "state": "on",
   "room": "Lounge",
   "floor": "Downstairs",
   "device_class": null,
   "details": {
    "can": [
     "brightness",
     "colour",
     "warmth"
    ],
    "brightness_percent": 80
   }
  },
  {
   "id": "media_player.tv",
   "name": "TV",
   "kind": "media_player",
   "state": "playing",
   "room": "Lounge",
   "floor": "Downstairs",
   "device_class": null,
   "details": {
    "volume_percent": 30
   }
  },
  {
   "id": "cover.lounge_curtains",
   "name": "Lounge curtains",
   "kind": "cover",
   "state": "open",
   "room": "Lounge",
   "floor": "Downstairs",
   "device_class": "curtain",
   "details": {
    "position_percent": 100
   }
  },
  {
   "id": "climate.lounge",
   "name": "Lounge heater",
   "kind": "climate",
   "state": "off",
   "room": "Lounge",
   "floor": "Downstairs",
   "device_class": null,
   "details": {
    "temperature": 20,
    "current_temperature": 21,
    "min_temperature": 7,
    "max_temperature": 30,
    "modes": [
     "off",
     "heat",
     "cool"
    ]
   }
  },
  {
   "id": "sensor.lounge_temperature",
   "name": "Lounge temperature",
   "kind": "sensor",
   "state": "21.5",
   "room": "Lounge",
   "floor": "Downstairs",
   "device_class": "temperature",
   "details": {
    "unit": "°C"
   }
  },
  {
   "id": "light.kitchen",
   "name": "Kitchen light",
   "kind": "light",
   "state": "on",
   "room": "Kitchen",
   "floor": "Downstairs",
   "device_class": null,
   "details": {
    "can": [
     "brightness"
    ],
    "brightness_percent": 100
   }
  },
  {
   "id": "switch.oven",
   "name": "Oven",
   "kind": "switch",
   "state": "off",
   "room": "Kitchen",
   "floor": "Downstairs",
   "device_class": null,
   "details": {}
  },
  {
   "id": "switch.fridge",
   "name": "Fridge",
   "kind": "switch",
   "state": "on",
   "room": "Kitchen",
   "floor": "Downstairs",
   "device_class": null,
   "details": {}
  },
  {
   "id": "light.bedroom",
   "name": "Bedroom light",
   "kind": "light",
   "state": "on",
   "room": "Bedroom",
   "floor": "Upstairs",
   "device_class": null,
   "details": {
    "can": [
     "brightness",
     "colour",
     "warmth"
    ],
    "brightness_percent": 80
   }
  },
  {
   "id": "fan.bedroom",
   "name": "Bedroom fan",
   "kind": "fan",
   "state": "off",
   "room": "Bedroom",
   "floor": "Upstairs",
   "device_class": null,
   "details": {
    "can": [
     "speed"
    ],
    "speed_percent": 50
   }
  },
  {
   "id": "light.study",
   "name": "Study light",
   "kind": "light",
   "state": "unavailable",
   "room": "Study",
   "floor": "Upstairs",
   "device_class": null,
   "details": {
    "can": [
     "brightness"
    ],
    "brightness_percent": 100
   }
  },
  {
   "id": "vacuum.robot",
   "name": "Robot vacuum",
   "kind": "vacuum",
   "state": "docked",
   "room": "Landing",
   "floor": "Upstairs",
   "device_class": null,
   "details": {}
  },
  {
   "id": "cover.garage_door",
   "name": "Garage door",
   "kind": "cover",
   "state": "closed",
   "room": "Garage",
   "floor": "Outside",
   "device_class": "garage",
   "details": {
    "position_percent": 0
   }
  },
  {
   "id": "light.garden",
   "name": "Garden lights",
   "kind": "light",
   "state": "off",
   "room": "Garden",
   "floor": "Outside",
   "device_class": null,
   "details": {
    "can": []
   }
  }
 ],
 "FOUND": [
  {
   "new": {
    "id": "found_lamp",
    "name": "Bedside lamp",
    "maker": "Bluetooth bulb",
    "found_by": "Bluetooth"
   },
   "device": {
    "id": "light.bedside",
    "name": "Bedside lamp",
    "kind": "light",
    "state": "off",
    "room": "Bedroom",
    "floor": "Upstairs",
    "device_class": null,
    "details": {
     "can": [
      "brightness"
     ]
    }
   }
  },
  {
   "new": {
    "id": "found_lock",
    "name": "Back door lock",
    "maker": "Bluetooth lock",
    "found_by": "Bluetooth"
   },
   "device": {
    "id": "lock.back_door",
    "name": "Back door",
    "kind": "lock",
    "state": "locked",
    "room": "Kitchen",
    "floor": "Downstairs",
    "device_class": null,
    "details": {}
   }
  },
  {
   "new": {
    "id": "found_speaker",
    "name": "Kitchen speaker",
    "maker": "Network speaker",
    "found_by": "your network"
   },
   "device": {
    "id": "media_player.kitchen",
    "name": "Kitchen speaker",
    "kind": "media_player",
    "state": "idle",
    "room": "Kitchen",
    "floor": "Downstairs",
    "device_class": null,
    "details": {
     "volume_percent": 25
    }
   }
  }
 ],
 "PRETEND": {
  "person": [
   "home",
   "not_home"
  ],
  "sun": [
   "above_horizon",
   "below_horizon"
  ],
  "binary_sensor": [
   "on",
   "off"
  ]
 },
 "COMMANDS": {
  "light": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [
     "brightness_percent",
     "color",
     "warmth_kelvin"
    ],
    "required": [],
    "result": [
     "on"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   }
  },
  "switch": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "on"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   }
  },
  "input_boolean": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "on"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   }
  },
  "fan": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [
     "speed_percent"
    ],
    "required": [],
    "result": [
     "on"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   }
  },
  "humidifier": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "on"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   },
   "set_humidity": {
    "service": "set_humidity",
    "words": "Set",
    "optional": [],
    "required": [
     "humidity_percent"
    ],
    "result": [],
    "asks": ""
   }
  },
  "cover": {
   "open": {
    "service": "open_cover",
    "words": "Open",
    "optional": [],
    "required": [],
    "result": [
     "open",
     "opening"
    ],
    "asks": ""
   },
   "close": {
    "service": "close_cover",
    "words": "Close",
    "optional": [],
    "required": [],
    "result": [
     "closed",
     "closing"
    ],
    "asks": ""
   },
   "stop": {
    "service": "stop_cover",
    "words": "Stop",
    "optional": [],
    "required": [],
    "result": [],
    "asks": ""
   },
   "set_position": {
    "service": "set_cover_position",
    "words": "Move",
    "optional": [],
    "required": [
     "position_percent"
    ],
    "result": [],
    "asks": ""
   }
  },
  "valve": {
   "open": {
    "service": "open_valve",
    "words": "Open",
    "optional": [],
    "required": [],
    "result": [
     "open",
     "opening"
    ],
    "asks": "it lets water or gas through"
   },
   "close": {
    "service": "close_valve",
    "words": "Close",
    "optional": [],
    "required": [],
    "result": [
     "closed",
     "closing"
    ],
    "asks": ""
   }
  },
  "lock": {
   "lock": {
    "service": "lock",
    "words": "Lock",
    "optional": [],
    "required": [],
    "result": [
     "locked",
     "locking"
    ],
    "asks": ""
   },
   "unlock": {
    "service": "unlock",
    "words": "Unlock",
    "optional": [],
    "required": [],
    "result": [
     "unlocked",
     "unlocking"
    ],
    "asks": "it unlocks a door"
   }
  },
  "climate": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "!off"
    ],
    "asks": "it can start heating"
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   },
   "set_temperature": {
    "service": "set_temperature",
    "words": "Set",
    "optional": [
     "mode"
    ],
    "required": [
     "temperature"
    ],
    "result": [],
    "asks": ""
   },
   "set_mode": {
    "service": "set_hvac_mode",
    "words": "Switch",
    "optional": [],
    "required": [
     "mode"
    ],
    "result": [],
    "asks": ""
   }
  },
  "water_heater": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "!off"
    ],
    "asks": "it can start heating"
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   },
   "set_temperature": {
    "service": "set_temperature",
    "words": "Set",
    "optional": [],
    "required": [
     "temperature"
    ],
    "result": [],
    "asks": "it can start heating"
   }
  },
  "media_player": {
   "turn_on": {
    "service": "turn_on",
    "words": "Turn on",
    "optional": [],
    "required": [],
    "result": [
     "!off"
    ],
    "asks": ""
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off",
     "standby"
    ],
    "asks": ""
   },
   "play": {
    "service": "media_play",
    "words": "Play",
    "optional": [],
    "required": [],
    "result": [
     "playing",
     "buffering"
    ],
    "asks": ""
   },
   "pause": {
    "service": "media_pause",
    "words": "Pause",
    "optional": [],
    "required": [],
    "result": [
     "paused"
    ],
    "asks": ""
   },
   "stop": {
    "service": "media_stop",
    "words": "Stop",
    "optional": [],
    "required": [],
    "result": [],
    "asks": ""
   },
   "next": {
    "service": "media_next_track",
    "words": "Skip to the next track on",
    "optional": [],
    "required": [],
    "result": [],
    "asks": ""
   },
   "previous": {
    "service": "media_previous_track",
    "words": "Go back a track on",
    "optional": [],
    "required": [],
    "result": [],
    "asks": ""
   },
   "set_volume": {
    "service": "volume_set",
    "words": "Set",
    "optional": [],
    "required": [
     "volume_percent"
    ],
    "result": [],
    "asks": ""
   }
  },
  "vacuum": {
   "start": {
    "service": "start",
    "words": "Start",
    "optional": [],
    "required": [],
    "result": [
     "cleaning"
    ],
    "asks": ""
   },
   "pause": {
    "service": "pause",
    "words": "Pause",
    "optional": [],
    "required": [],
    "result": [
     "paused",
     "idle"
    ],
    "asks": ""
   },
   "return_to_base": {
    "service": "return_to_base",
    "words": "Send home",
    "optional": [],
    "required": [],
    "result": [
     "returning",
     "docked"
    ],
    "asks": ""
   }
  },
  "lawn_mower": {
   "start": {
    "service": "start_mowing",
    "words": "Start",
    "optional": [],
    "required": [],
    "result": [
     "mowing"
    ],
    "asks": "it has moving blades"
   },
   "pause": {
    "service": "pause",
    "words": "Pause",
    "optional": [],
    "required": [],
    "result": [
     "paused"
    ],
    "asks": ""
   },
   "dock": {
    "service": "dock",
    "words": "Send home",
    "optional": [],
    "required": [],
    "result": [
     "docked",
     "returning"
    ],
    "asks": ""
   }
  },
  "siren": {
   "turn_on": {
    "service": "turn_on",
    "words": "Sound",
    "optional": [],
    "required": [],
    "result": [
     "on"
    ],
    "asks": "it is loud"
   },
   "turn_off": {
    "service": "turn_off",
    "words": "Turn off",
    "optional": [],
    "required": [],
    "result": [
     "off"
    ],
    "asks": ""
   }
  },
  "alarm_control_panel": {
   "arm_home": {
    "service": "alarm_arm_home",
    "words": "Arm for staying in:",
    "optional": [],
    "required": [],
    "result": [
     "armed_home",
     "arming"
    ],
    "asks": ""
   },
   "arm_away": {
    "service": "alarm_arm_away",
    "words": "Arm for going out:",
    "optional": [],
    "required": [],
    "result": [
     "armed_away",
     "arming"
    ],
    "asks": ""
   },
   "disarm": {
    "service": "alarm_disarm",
    "words": "Disarm",
    "optional": [],
    "required": [],
    "result": [
     "disarmed"
    ],
    "asks": "it turns off your alarm"
   }
  },
  "scene": {
   "activate": {
    "service": "turn_on",
    "words": "Activate scene",
    "optional": [],
    "required": [],
    "result": [],
    "asks": "a scene can change anything"
   }
  },
  "script": {
   "run": {
    "service": "turn_on",
    "words": "Run script",
    "optional": [],
    "required": [],
    "result": [],
    "asks": "a script can do anything"
   }
  },
  "button": {
   "press": {
    "service": "press",
    "words": "Press",
    "optional": [],
    "required": [],
    "result": [],
    "asks": "Boma can't tell what the button does"
   }
  }
 },
 "WORDS": {
  "HEAT": "heat|heater|heating|oven|stove|cooker|cooktop|hob|hotplate|hot plate|kettle|iron|toaster|grill|fryer|airfryer|boiler|geyser|furnace|fireplace|radiator|sauna|immersion|hair dryer|hairdryer|straightener|electric blanket|shower|microwave|jiko|birika|pasi|tanuri|tanuru",
  "ENTRY": "door|garage|gate|lock|entrance|mlango|geti|lango|kufuli|gereji",
  "KEEP_ON": "fridge|refrigerator|freezer|friji|jokofu|router|modem|wifi|wi fi|network|server|nas|boma|home assistant|raspberry|medical|oxygen|cpap|ventilator|dialysis|nebuliser|nebulizer|alarm|aquarium|incubator|cctv|camera",
  "LIGHT": "light|lamp|bulb|taa"
 },
 "WINDOW_COVERINGS": [
  "awning",
  "blind",
  "curtain",
  "shade",
  "shutter"
 ],
 "COOL_MODES": [
  "cool",
  "dry",
  "fan_only",
  "off"
 ],
 "COLOR_NAMES": [
  "aliceblue",
  "antiquewhite",
  "aqua",
  "aquamarine",
  "azure",
  "beige",
  "bisque",
  "black",
  "blanchedalmond",
  "blue",
  "blueviolet",
  "brown",
  "burlywood",
  "cadetblue",
  "chartreuse",
  "chocolate",
  "coral",
  "cornflowerblue",
  "cornsilk",
  "crimson",
  "cyan",
  "darkblue",
  "darkcyan",
  "darkgoldenrod",
  "darkgray",
  "darkgreen",
  "darkgrey",
  "darkkhaki",
  "darkmagenta",
  "darkolivegreen",
  "darkorange",
  "darkorchid",
  "darkred",
  "darksalmon",
  "darkseagreen",
  "darkslateblue",
  "darkslategray",
  "darkslategrey",
  "darkturquoise",
  "darkviolet",
  "deeppink",
  "deepskyblue",
  "dimgray",
  "dimgrey",
  "dodgerblue",
  "firebrick",
  "floralwhite",
  "forestgreen",
  "fuchsia",
  "gainsboro",
  "ghostwhite",
  "gold",
  "goldenrod",
  "gray",
  "green",
  "greenyellow",
  "grey",
  "honeydew",
  "hotpink",
  "indianred",
  "indigo",
  "ivory",
  "khaki",
  "lavender",
  "lavenderblush",
  "lawngreen",
  "lemonchiffon",
  "lightblue",
  "lightcoral",
  "lightcyan",
  "lightgoldenrodyellow",
  "lightgray",
  "lightgreen",
  "lightgrey",
  "lightpink",
  "lightsalmon",
  "lightseagreen",
  "lightskyblue",
  "lightslategray",
  "lightslategrey",
  "lightsteelblue",
  "lightyellow",
  "lime",
  "limegreen",
  "linen",
  "magenta",
  "maroon",
  "mediumaquamarine",
  "mediumblue",
  "mediumorchid",
  "mediumpurple",
  "mediumseagreen",
  "mediumslateblue",
  "mediumspringgreen",
  "mediumturquoise",
  "mediumvioletred",
  "midnightblue",
  "mintcream",
  "mistyrose",
  "moccasin",
  "navajowhite",
  "navy",
  "navyblue",
  "oldlace",
  "olive",
  "olivedrab",
  "orange",
  "orangered",
  "orchid",
  "palegoldenrod",
  "palegreen",
  "paleturquoise",
  "palevioletred",
  "papayawhip",
  "peachpuff",
  "peru",
  "pink",
  "plum",
  "powderblue",
  "purple",
  "red",
  "rosybrown",
  "royalblue",
  "saddlebrown",
  "salmon",
  "sandybrown",
  "seagreen",
  "seashell",
  "sienna",
  "silver",
  "skyblue",
  "slateblue",
  "slategray",
  "slategrey",
  "snow",
  "springgreen",
  "steelblue",
  "tan",
  "teal",
  "thistle",
  "tomato",
  "turquoise",
  "violet",
  "wheat",
  "white",
  "whitesmoke",
  "yellow",
  "yellowgreen"
 ],
 "HEATS": "it can start heating",
 "PERCENTS": {
  "brightness_percent": "Brightness",
  "volume_percent": "Volume",
  "position_percent": "Position",
  "speed_percent": "Speed",
  "humidity_percent": "Humidity"
 },
 "ABILITIES": {
  "brightness_percent": [
   "brightness",
   "can't be dimmed"
  ],
  "color": [
   "colour",
   "can't change colour"
  ],
  "warmth_kelvin": [
   "warmth",
   "can't change how warm its white is"
  ],
  "speed_percent": [
   "speed",
   "has no speed setting"
  ]
 },
 "BUTTONS": {
  "cover": [
   [
    [
     "closed",
     "closing"
    ],
    "open"
   ],
   "close"
  ],
  "valve": [
   [
    [
     "closed",
     "closing"
    ],
    "open"
   ],
   "close"
  ],
  "lock": [
   [
    [
     "locked",
     "locking"
    ],
    "unlock"
   ],
   "lock"
  ],
  "vacuum": [
   [
    [
     "cleaning"
    ],
    "return_to_base"
   ],
   "start"
  ],
  "lawn_mower": [
   [
    [
     "mowing"
    ],
    "dock"
   ],
   "start"
  ],
  "scene": [
   [
    [],
    ""
   ],
   "activate"
  ],
  "script": [
   [
    [],
    ""
   ],
   "run"
  ],
  "button": [
   [
    [],
    ""
   ],
   "press"
  ]
 },
 "KNOWN_STATES": {
  "light": [
   "on",
   "off"
  ],
  "switch": [
   "on",
   "off"
  ],
  "input_boolean": [
   "on",
   "off"
  ],
  "fan": [
   "on",
   "off"
  ],
  "humidifier": [
   "on",
   "off"
  ],
  "siren": [
   "on",
   "off"
  ],
  "binary_sensor": [
   "on",
   "off"
  ],
  "person": [
   "home",
   "not_home"
  ],
  "cover": [
   "open",
   "closed",
   "opening",
   "closing"
  ],
  "valve": [
   "open",
   "closed",
   "opening",
   "closing"
  ],
  "lock": [
   "locked",
   "unlocked",
   "locking",
   "unlocking",
   "jammed"
  ],
  "media_player": [
   "on",
   "off",
   "idle",
   "playing",
   "paused",
   "standby",
   "buffering"
  ],
  "vacuum": [
   "cleaning",
   "docked",
   "returning",
   "paused",
   "idle",
   "error"
  ]
 },
 "SENSOR_WORDS": {
  "motion": [
   "motion",
   "no motion"
  ],
  "occupancy": [
   "somebody there",
   "nobody there"
  ],
  "presence": [
   "somebody there",
   "nobody there"
  ],
  "door": [
   "open",
   "closed"
  ],
  "garage_door": [
   "open",
   "closed"
  ],
  "window": [
   "open",
   "closed"
  ],
  "opening": [
   "open",
   "closed"
  ],
  "moisture": [
   "water",
   "no water"
  ],
  "smoke": [
   "smoke",
   "no smoke"
  ],
  "gas": [
   "gas",
   "no gas"
  ],
  "battery": [
   "a low battery",
   "a good battery"
  ]
 },
 "AI_OFF": "The AI is switched off. Saved rules still run, and you can use the House tab. Turn the AI back on to chat.",
 "NOTE": "This is a practice house, so try anything. The demo reads simple requests like these. At home, Boma uses Claude, so you can say it your own way.",
 "EXAMPLES": [
  "Turn everything off downstairs",
  "When Amina gets home after dark, turn on the hall light",
  "Unlock the front door",
  "What’s still on?"
 ]
};
