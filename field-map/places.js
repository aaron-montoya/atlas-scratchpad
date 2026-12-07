// Hand-curated map points and constraint cards.
// Coordinates are approximate (good to a mile or two); check them on the map before relying on them.

window.FENN_SPOTS = [
  // Fenn search spots named in the memoir ("The Treasure Trail", prologue). Used for the 75-mile rings.
  { name: "Nine Mile Hole", lat: 44.6490, lng: -110.9470, note: "Madison River. Justin and Brandon's \"sacred ground\"." },
  { name: "Barns Hole", lat: 44.6536, lng: -111.0720, note: "Madison River near the west entrance." },
  { name: "Firehole Canyon", lat: 44.6318, lng: -110.8650, note: "Firehole River above Madison Junction." },
  { name: "Harlequin Lake", lat: 44.6467, lng: -110.8906, note: "Short hike off the Madison road." },
  { name: "Nez Perce Creek", lat: 44.5760, lng: -110.8320, note: "Firehole tributary." },
  { name: "Sentinel Creek", lat: 44.5550, lng: -110.8450, note: "Firehole tributary, Midway area." },
  { name: "Iron Springs (approx.)", lat: 44.6700, lng: -110.7300, note: "Along the Gibbon River. Where Brandon first joined his Fenn search." },
  { name: "Stevenson Island", lat: 44.5150, lng: -110.4050, note: "Yellowstone Lake." },
  { name: "Sinks Canyon", lat: 42.7380, lng: -108.8070, note: "Near Lander, WY. Outside the park, where Tucker could come." },
  // Named in press coverage of his Fenn search (ExplorersWeb): "from ... Ojo Caliente, New Mexico, to ... Glacier National Park, Montana".
  { name: "Ojo Caliente, NM", lat: 36.3036, lng: -106.0539, note: "Named in press coverage of his Fenn search." },
  { name: "Glacier National Park (somewhere in it)", lat: 48.6967, lng: -113.7183, note: "Named in press coverage of his Fenn search; exact spots unknown." }
  // Not placed (location unknown): Highway Hole, Iron Pipe / "Water Hole", Secret Valley.
];

window.CANDIDATES = [
  { name: "Baker's Hole", short: true, lat: 44.7042, lng: -111.1014, note: "Campground on the Madison. In the memoir Justin holds a spot here for Brandon (\"I wait for you\"), who then claims \"his temporary kingdom\"." },
  { name: "Maddox Hole", short: true, lat: 45.6293707, lng: -112.6919687, note: "USGS position. Officially classed as a bend of the Big Hole River at Melrose, so the bend and the Hole are one feature. Land around it is private or unmarked. Salmon Fly Fishing Access Site (state land, 45.62439, -112.68805) is about 0.4 mi away. Maiden Rock is a few miles upstream." },
  { name: "Blacktail Deer Creek", short: true, lat: 45.22375, lng: -112.6378, note: "Pin is at Blacktail Meadows Fishing Access Site in Dillon, near the creek's mouth. Grandpa Fitzwater's home creek. The memoir says it taught him \"about waiting, about hope\" and that \"each cast was a story\". The creek runs about 38 miles; the Blacktail Wildlife Management Area and BLM land are upstream." },
  { name: "Wisdom, MT", lat: 45.6177, lng: -113.4479, note: "Stanza 1 \"Wisdom\". Lewis and Clark named the Big Hole the Wisdom River." },
  { name: "Jackson, MT", lat: 45.3672, lng: -113.4092, note: "Upper Big Hole valley (upriver from Wisdom)." },
  { name: "Wise River, MT", lat: 45.7924, lng: -112.9497, note: "Where the Big Hole bends east and the Pioneer Mountains Scenic Byway starts." },
  { name: "Polaris, MT", lat: 45.3721, lng: -113.1180, note: "South end of the byway. Polaris is in Ursa Minor; East Pioneers lie to the east." },
  { name: "Lemhi Pass", lat: 44.9744, lng: -113.4433, note: "Lewis and Clark crossing, Sacagawea memorial; possible \"ancient gates\"." },
  { name: "Clark Canyon Dam", lat: 44.9990, lng: -112.8550, note: "Camp Fortunate lies under the reservoir." },
  { name: "Beaverhead Rock", lat: 45.3874, lng: -112.4569, note: "Landmark Sacagawea recognized in 1805." },
  { name: "Twin Bridges, MT", lat: 45.5446, lng: -112.3328, note: "Beaverhead, Big Hole and Ruby come together here." },
  { name: "Dillon, MT", lat: 45.2163, lng: -112.6375, note: "Grandpa Fitzwater country." },
  { name: "Bannack", lat: 45.1610, lng: -112.9950, note: "Grasshopper Creek ghost town." },
  { name: "Jackson Hot Springs", lat: 45.3674237, lng: -113.4042213, note: "USGS position. Clark named this the Hot Springs Valley (1806). Possible \"waters' silent flight\" (steam). Resort is private." },
  { name: "Elkhorn Hot Springs", lat: 45.4589736, lng: -113.107168, note: "USGS position. On Hot Springs Creek about 3 mi west of Comet Mountain (family cabin) and 6 mi north of Polaris. Possible \"waters' silent flight\" (steam)." }
];

// Constraint cards. Quotes are Justin's words as recorded in the notes doc.
window.RULES = [
  { group: "On the map", items: [
    { title: "Below 11,000 ft", map: "Black-out layer + elevation on tap",
      quotes: [["It’s not above 11,000 ft.", "Justin interview"], ["I can put an upper bound of certainly below 11,000 ft", "Justin interview"]] },
    { title: "Public, legally accessible land, no fee", map: "Public land layer",
      quotes: [["The treasure is hidden on publicly accessible land.", "Access rules post"], ["No, not as of today.", "Website: Do you have to pay to get into the location?"], ["It is NOT on private property or any location that requires special permission, insider knowledge, or breaking any laws to access.", "Access rules post"]] },
    { title: "Not Colorado, not Oregon", map: "Ruled-out states layer",
      quotes: [["The treasure is not in Colorado. The treasure and all associated clues are not in Oregon.", "Q&A notes"], ["You don't need to worry about the state when I eliminate it. No clues or stops or treasure.", "Q&A notes"]] },
    { title: "National parks: not ruled out, but unlikely for the hide", map: "Park Service layer",
      quotes: [["I'm not going to say yes or no", "Q&A notes: Are national parks ruled out?"], ["If your dog is the outdoors type, absolutely!", "Website: Can I bring my dog?"], ["Yes but things can change.", "Q&A notes: Can you bring dogs without breaking the rules of the area?"]],
      note: "Most parks charge entry and ban dogs on trails, which conflicts with the no-fee and dog answers. Those answers are about the hide spot, not every clue." },
    { title: "Within 75 miles of a place he searched for Fenn (weak filter)", map: "Known Fenn spots, optional rings",
      quotes: [["Yeah that’s true. At some point I searched within that 75 mile radius. When I first heard about the Fenn treasure I thought it was any mountain that is rocky, not just The Rocky Mountains.", "Q&A notes"]],
      note: "He searched for years and widely, and there's no complete list of where. The known spots come from the memoir's 2018 list and press coverage, so the rings are reference only and can't rule a place out." },
    { title: "A mile or less on foot", map: "1-mile ring tool",
      quotes: [["You don’t need to go more than a mile for where the treasure is at.", "Q&A notes"], ["You don't need to hike more than a mile to figure out where the treasure is at.", "Website"], ["You don’t need a high-clearance vehicle to find the treasure.", "Website FAQ"]] },
    { title: "Inside the book's mapped search area", map: "Use the book map",
      quotes: [["No.", "Website FAQ: Is the treasure hidden outside the mapped search area?"], ["I think it’s a good primer.", "Q&A notes: the map in the book"]] }
  ]},
  { group: "In the field", items: [
    { title: "Off trail, natural setting", quotes: [["I didn’t put it in close proximity to any man-made trail. It’s a little ways off.", "Justin interview"], ["The treasure is not associated with any man-made structure. It is not hidden at a structure. You don't need to touch a structure.", "Website"]] },
    { title: "Nothing dangerous", quotes: [["You don’t need rope.", "Q&A notes"], ["Nothing dangerous is required.", "Website: dangerous water crossings"], ["You don’t have to.", "Q&A notes: Do you need to get your feet wet?"], ["Completely avoid searching in the snow or any bitter cold conditions.", "Website"]] },
    { title: "Something gets moved", quotes: [["Something will need to be manipulated to find the treasure. Depending on the conditions yes a flashlight could be helpful", "Q&A notes"]] },
    { title: "The spot itself", quotes: [["No, not to my knowledge", "Q&A notes: anyone in the small kitchen-sized area?"], ["The most accurate answer is no", "Q&A notes: a significant clue 15 ft from the treasure?"], ["The container will be immediately recognizable.", "Website"]] }
  ]},
  { group: "The poem", items: [
    { title: "Order and precision", quotes: [["Yes from the top of the poem to the bottom.", "Justin interview"], ["If you've solved the poem in its entirety, you'll end up at an exact location.", "Website"], ["Each clue in the poem is not meant to convey great distance", "Q&A notes"]] },
    { title: "Stanza 2", quotes: [["Yes, I think that’s fair.", "Justin interview: walking distance from silent flight to the Hole?"], ["Yes.", "Q&A notes: has anyone figured out the Hole?"], ["No.", "Q&A notes: is the Hole the man-made clue?"], ["There’s only one correct interpretation.", "Q&A notes: cast your pole"]] },
    { title: "Stanza 3", quotes: [["You only need to worry about ursa east.", "Q&A notes"], ["The bride is something that is visible.", "Q&A notes"], ["The bride is not a person that’s alive right now.", "Justin interview"], ["It would be a little strange to discover the bride without understanding the gates", "Q&A notes"], ["Yes, it’s that simple.", "YouTube interview: return her face can point beyond walking distance"]] },
    { title: "Stanza 4 and the checkpoint", quotes: [["Stanza 4", "Q&A notes: where boots on the ground are required"], ["That's fair to say", "Justin interview: checkpoint at least halfway"], ["Yes there is some implication there", "Q&A notes: checkpoint tied to a topographic feature"], ["No, no it can’t.", "YouTube interview: can the checkpoint burn?"]] },
    { title: "Progress so far", quotes: [["Several searchers have solved at least the first two clues of the poem.", "Website: checkpoint update"], ["Part of this stanza has been solved. At least part.", "Q&A notes: stanza 3"]],
      note: "The same website update says some people have been within 200 feet of the checkpoint. YouTube interview (paraphrase): multiple people, not working together, have solved at least six clues." }
  ]}
];

// Small towns and personal spots labeled on Justin's book/website map. The rest of that map labels
// state capitals, each state's highest peak, and national parks, monuments and big public areas,
// so these stand out as chosen for personal reasons. Coordinates approximate.
window.MAP_LABELS = [
  { name: "Polaris, MT", lat: 45.3721, lng: -113.1180, why: "Tiny settlement in Grandpa Fitzwater's corner of Montana. Also the North Star (Ursa Minor)." },
  { name: "Dillon, MT", lat: 45.2163, lng: -112.6375, why: "Small ranch town in Grandpa Fitzwater's country; on the memoir's southwest Montana place list." },
  { name: "Cody, WY", lat: 44.5263, lng: -109.0565, why: "Not found in the memoir. Reason for the label unknown." },
  { name: "Sinks Canyon State Park, WY", lat: 42.7380, lng: -108.8070, why: "One of his Fenn search spots; he could bring Tucker there." },
  { name: "Redmond, WA", lat: 47.6740, lng: -122.1215, why: "His Microsoft years (memoir also names Novelty Hill and Union Hill Road)." },
  { name: "Tucson, AZ", lat: 32.2226, lng: -110.9747, why: "Where he grew up; Brandon's memorial is in rough country near there." },
  { name: "Lukeville, AZ", lat: 31.8820, lng: -112.8160, why: "Tiny border town. Not on the memoir's place list; reason unknown." },
  { name: "Alamogordo, NM", lat: 32.8995, lng: -105.9603, why: "Posey family country in the Sacramento Mountains area." },
  { name: "Cloudcroft, NM", lat: 32.9573, lng: -105.7428, why: "Posey family country; on the memoir's New Mexico place list." },
  { name: "Heron Lake State Park, NM", lat: 36.6820, lng: -106.6920, why: "On the memoir's New Mexico place list." }
];
