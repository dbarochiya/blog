# The Scale of AI vs. Humanity

*We already know how to match the scale of human brains with silicon. The hard part is doing it without burning hundreds of times more power.*

*Late 2026 · Grounded in verified primary sources, Epoch AI estimates, and peer-reviewed biology*

---

Most people assume giant AI data centers have already left the human brain in the dust. In sheer size, they have. Take one 100,000-chip Blackwell cluster built from 1,389 standard GB200 racks: it delivers roughly 40,000 human brains of real arithmetic and 18 petabytes of fast built-in RAM, over 200 times the memory of one human cortex. Yet computers are far less impressive once you read the power meter. That same cluster pulls 192 to 211 megawatts of electricity, roughly the power of 9.6 to 10.5 million human brains, leaving it 240 to 264 times less efficient per unit of math.

Contrast that with a child learning to catch a ball on a sunny afternoon. A few missed grabs, lunch, and an hour of play usually do the trick. Three pounds of tissue inside that skull handle gravity, wind, muscle timing, and depth on about 20 watts, dimmer than a bedroom bulb, while systems drawing city-scale power still stumble over ordinary physical common sense.

In late 2026, silicon already recalls facts far better than any person, writes software faster than anyone can read, and sends light across oceans near vacuum speed. Measuring the whole gap fairly means checking four simple areas one by one, looking at where AI already wins, where it falls behind, how long catching up might take, and what changes once power drops.

## I. Two ground rules

First, count electricity at the wall plug. Chip makers love quoting peak speeds measured under ideal conditions. Every AI number here includes cooling pumps, power losses, and idle time spent waiting for data.

Second, admit the brain speed is an estimate. Neuroscientists do not agree on one exact tally of operations per second inside a living brain; published estimates run from 1 quadrillion to 100 quadrillion. Throughout this piece, we steer by the middle number, 10 quadrillion operations per second, and show the low and high ends whenever timelines depend on it.

## II. Four yardsticks

Raw speed never tells the whole story about how a computing system survives in the real world. Four measurements carry the whole picture: efficiency and heat, memory and storage, communication and speed, and learning.

### Efficiency and heat

Efficiency is how much useful work you get per watt of electricity. Heat density is how tightly that power packs into physical space. On the AI side we use real wall power; on the human side we divide 20 watts across 1.4 liters of tissue.

Silicon wins easily on packing arithmetic into a tiny space. One flagship 2026 AI chip, NVIDIA’s Blackwell B200, crams nearly 79 times more operations per second into each cubic centimeter than mid-range brain tissue.

Serving dozens of users at once also splits one chip’s work across the crowd, putting the energy spent generating a single word-piece near a few joules, close to the energy a person spends speaking. Of course, those same 20 watts also keep the person breathing, seeing, and standing upright.

On full-workload power, the gap opens wide. Matching our middle brain estimate on a standalone B200 takes 3,750 watts at the wall, roughly two full-power hairdryers running continuously beside a dim 20-watt bulb. That is 187.5 times more electricity per unit of work (and 240 to 264 times more across full GB200 rack clusters). Squeezing all that draw into thumbnail-sized silicon dumps about 4,375 times more heat per cubic centimeter than brain tissue. Blood flow keeps a skull comfortable; a server rack needs pumps and chilled liquid plates.

[[VISUAL 1: Efficiency and heat — Horizontal comparisons against one human brain: 79× denser raw arithmetic (ahead), ~1× batched energy per spoken word (on par, with 20 W full-body catch), 187.5× more wall electricity on a single chip (20 W bulb vs. two 3,750 W hairdryers; 240–264× across GB200 racks), and ~4,375× higher heat density (warm blood vs. chilled liquid plate).]]
*Visual 1. Silicon packs arithmetic far more tightly than brain tissue, while burning 187.5 times more electricity per chip and releasing 4,375 times more heat per cubic centimeter.*

### Memory and storage

People often call three very different parts of a computer “memory,” so it helps to separate them before comparing silicon with a skull. Flash storage, like the drive in a phone or laptop, holds plenty of data slowly and keeps files when unplugged. A processor chip is the small silicon square that does the math. Built-in working RAM is tiny, ultra-fast memory welded millimeters beside the chip so math never waits on slow drives; one B200 carries 180 gigabytes of it (up to 192 gigabytes on some Blackwell versions). An AI model’s “weights” are simply the billions or trillions of learned numbers sitting inside that RAM.

With those pieces clear, one human cortex’s 86.1 terabytes of connections faces three different tests.

On long-term packing density, bare flash beats cortical synapses by roughly 910 to 1,040 times per cubic centimeter. An entire human cortex fits comfortably on one big enterprise flash drive.

On surviving unplugged, biology flips the result. Flash loses its charge in years unless powered and rewritten. Proven laboratory DNA fits those same 86.1 terabytes into 0.40 milligrams, smaller than a grain of salt, drawing zero watts for over a thousand years. Living cells stitch DNA with very little energy; factory chemical synthesis still wastes huge amounts of reagents and power.

On keeping weights live beside the math, AI hits a packaging bottleneck. Why compare 478 whole chips instead of flash or RAM alone? Flash is slow storage (about 0.70 of a 122.88-terabyte drive, roughly 74 cubic centimeters), not live working RAM. Count fast 36-gigabyte RAM cubes alone and 86.1 terabytes takes 2,391 cubes: just 208 cubic centimeters (smaller than a coffee mug, about 0.15 times a skull’s volume), yet drawing 7.16 kilowatts (358 times a 20-watt brain) just idling to refresh fading charges. Real servers force 478 whole B200 chips because that fast RAM is welded to each processor at 180 gigabytes per chip and cannot be plugged in like laptop sticks.

[[VISUAL 2: Memory and storage — Diagram defining flash storage, processor chip, and built-in working RAM (180 GB/chip), followed by three tests for one brain’s 86.1 TB: packing density (flash 910–1,040× denser than synapses), unplugged lifespan (flash fades in years vs. 0.40 mg DNA salt speck, 0 W, 1,000+ yr), and live working RAM (2,391 RAM cubes / 208 cm³ / 7.16 kW idle refresh; welded into 478 whole B200 chips vs. ~2.8 for math).]]
*Visual 2. Flash wins density and DNA wins unplugged lifespan, while fast working RAM needs 2,391 cubes (7.16 kW idling) welded across 478 chips to hold one cortex’s learned weights close.*

### Communication and speed

Moving a signal one millimeter inside a chip plays by different physics than sending it under an ocean, so communication splits by distance.

*Short hops.* Inside a head or computer, biology is much leaner, though the exact margin depends on which silicon link you compare against and how you count biological overhead. One chemical release between neighboring brain cells takes roughly 18 times less energy than an ultra-short chip bridge and about 37 times less than a slightly longer standard package link. Include amortized spike and resting overhead and realistic margins sit around 10 to 37 times cheaper than short copper bridges, 120 to 410 times cheaper than newer co-packaged optics, and 600 to 1,400 times cheaper than older plug-in aisle fiber modules. Still, brain cells fire on chance (about one time in four at baseline) instead of delivering guaranteed digital bits, and one full unamortized nerve spike burns roughly as much energy as a plug-in fiber module.

*Long haul.* Over long distances, glass fiber wins decisively. In May 2025, researchers in Japan pushed 1.02 petabits per second across 1,808 kilometers inside one hair-thin, 19-core glass fiber. Measured by bandwidth times distance, that single fiber beats the nerve bundle linking your brain’s two halves by roughly 9.22 trillion times under generous assumptions for the brain (200 million axons at 10 bits per second across 10 centimeters). Because typical cortical neurons fire more slowly, realistic literature ratios run from roughly 6 trillion all the way to 678 trillion times.

*Why it is still apples to oranges.* The power trade-off tilts back toward biology on that route. Japan’s demonstration needed 21 active signal boosters along the 1,808-kilometer line plus rack-scale lasers and processors drawing undisclosed kilowatts, while the brain’s 10-centimeter bridge powers itself.

[[VISUAL 3: Communication and speed — Split bar anchored at 1× Human Brain. Short hops (mm to aisle): brain cells 10–37× cheaper than chiplet copper (~18×/37× bare vesicle), 120–410× vs. co-packaged optics, 600–1,400× vs. plug-in fiber, with chance-firing and full-spike caveats. Long haul (bandwidth × distance): 0.125 mm Japanese fiber 6T–678T× ahead of corpus callosum (9.22T× base), noting 21 signal boosters.]]
*Visual 3. Biology leads short local hops by tens to hundreds of times, while boosted glass fiber dominates long-haul bandwidth times distance by trillions.*

### Learning

All-day audio recordings of real children put a teenager’s lifetime exposure at 100 million to 500 million words, including books and screens, far below the viral billion-word myth. Eighteen years of running a 20-watt brain adds up to just 3.16 megawatt-hours of electricity.

Across modern AI models (full 12-model breakdown in Visual 4 below), reading climbs to 15 trillion to 40 trillion tokens, roughly 30,000 to 400,000 times a child’s range. Lean open models like DeepSeek-V3 and V4-Flash span roughly 470 to 1,300 times an 18-year brain’s energy, while dense Llama 3.1 405B hit 14,329 times. At the top end, third-party Epoch AI estimates place closed giants like Grok 4 and GPT-4.5 around 70,000 to 143,000 times an 18-year brain.

Tracking those closed giants has grown harder since mid-2024 because major labs stopped publishing GPU-hours and power bills to guard unit economics, avoid incomplete pre-training snapshots as reinforcement learning grew past 10 percent of total compute, and omit teacher runs used to distill smaller models. EU rules also send large-model compute filings to regulators privately rather than to the public.

One common comparison needs a quick correction. Raw human senses stream roughly 1 billion bits every second (47.3 petabytes over 18 years) compared with 62.4 terabytes of text inside Llama 3.1, but raw video bytes carry far less density than written English. The real lesson is how aggressively a nervous system discards noise down to roughly 10 conscious bits per second while children learn physical cause and effect directly from the world.

[[VISUAL 4: Learning — Log-scale energy comparisons for 2024–2026 models tagged Disclosed Bills vs. Inferred Range vs. Epoch AI Estimate (vs. 3.16 MWh 18-yr brain): DeepSeek-V4-Flash ~470–940×, Kimi K2 ~561–1,121×, Llama 4 Maverick 1,106×, DeepSeek-V3 1,295×, Qwen3 ~895–1,790×, Llama 4 Scout 2,323×, DeepSeek-V4-Pro ~1,828–3,655×, Llama 3.1 405B 14,329×, GPT-5 ~9k–25k×, Grok 3 ~75k×, Grok 4 ~98k×, GPT-4.5 ~72k–143k×. Token bar: 100M–500M human vs. 14.8T–40T AI (30,000–400,000×). Footnote: raw video bytes (47.3 PB) aren't comparable to compressed text.]]
*Visual 4. Recent frontier training runs roughly 500 to over 140,000 times an 18-year human brain’s electricity, using disclosed bills where available and third-party estimates for closed labs.*

Put all four yardsticks onto one horizontal line to see late-2026 AI in a single glance.

[[VISUAL 5: Overall 4-yardstick scorecard — Diverging horizontal log balance centered on 1× Human Brain. Ahead (right): raw math density (~79×), flash density vs. synapses (~910–1,040×), long-haul glass fiber (6T–678T×, 9.22T× base). On par (center): batched spoken-word energy (~1×, 20 W full-body catch). Behind (left): short copper hops (10–37×), energy per step (187.5× chip / 240–264× rack), heat density (~4,375×), open-model training energy (470–14,329×), closed-frontier estimates (~9k–143k×), and words to learn (30k–400k×).]]
*Visual 5. Late-2026 AI leads raw density and boosted long-haul fiber, approaches parity on batched text output, and trails sharply on heat, short wiring, and training energy.*

## III. Thought experiment 1: matching one human brain

Before reading another line, look at what it actually takes to build a single match for one 20-watt human brain with late-2026 hardware.

[[VISUAL 6: One-brain recipe — Bespoke 1-on-1 “To match X → you need Y” icon diagram for one mid-range human brain: raw speed (brain → ~2.8 B200 chips), wall power (20 W bulb → two 3,750 W hairdryers, 187.5×), heat density (blood vessel → chilled plate, 4,375×), live working RAM 86.1 TB (synapses → 478 chips vs. 1 flash drive / 0.40 mg DNA), and learning energy (3.16 MWh → ~500–14,300× open / ~100k× closed est.).]]
*Visual 6. One human brain translated into late-2026 silicon across speed, wall power, cooling, live RAM, and training energy.*

That picture captures our main thesis in one glance. Matching raw speed is almost easy: fewer than three flagship chips do the math. Efficiency and memory are the trap. Wall power jumps 187.5 times higher, cooling demands chilled water plates, keeping learned weights close in built-in RAM balloons three chips to 478, and teaching the model takes hundreds to over a hundred thousand times an 18-year brain’s electricity. Even after buying and cooling all of that, raw speed still would not reproduce a child’s common sense or ability to learn new skills without erasing old ones.

### How many years behind?

Two different clocks decide when we close that 187.5-fold power gap.

The faster clock combines steady chip tweaks with clever software, which has been halving the computing needed for a fixed task roughly every eight months. Together, they push task-level efficiency across the 187.5-fold gap around 2030, give or take a couple of years. Still, software cuts the number of steps taken rather than the heat of each transistor flip, rounding hits a dead end at 1 bit, and lab breakthroughs usually wait five to fifteen years before replacing deployed data centers.

The slower clock tracks raw hardware alone once one-time precision shrinking runs out. Over the long haul, post-Dennard silicon improves energy efficiency roughly 25 to 40 percent a year. On that steady slope, crossing our middle 10-quadrillion-op/s brain estimate lands between 2042 and 2050. Assume the lower brain estimate and parity arrives around 2035 to 2039; assume the high estimate and it slips past 2060.

[[VISUAL 7: Two-clock timeline (2026–2060) — Blue hardware-only band crossing the mid-range brain baseline around 2042–2050 (marking 2035–2039 low and 2060+ high), faint violet dashed task-level curve bending near ~2030 at the 1-bit limit, and a subtle shaded 5–15 year lab-to-factory lag band.]]
*Visual 7. Software bends task efficiency near 2030, while raw hardware climbs steadily toward human-brain parity in the 2040s.*

### Seven technologies closing the gap

No single invention covers 187.5 times. Seven engineering bets are running in parallel, each far along a different part of the road from lab bench to shipping rack.

Right now, only lower-precision math and sparse routing are shipping broadly. Rounding weights to 4-bit or 3-value steps and waking only a few specialist pathways per question saves huge energy today, though precision halving stops flat at 1 bit by the late 2020s.

In early deployment, optical links are moving right onto chip edges so laser light replaces power-hungry copper wires between packages, ramping through the 2030s as laser efficiency and packaging yields improve. Close behind, 3D memory stacking and compute-in-memory aim straight at the 478-chip RAM bottleneck by stacking memory atop logic or multiplying weights inside memory cells. The snag is converting analog electrical currents back into digital numbers, which still eats 50 to 70 percent of the savings isolated lab demos celebrate, putting broad rollout roughly between 2028 and 2042.

In pilot and early research, event-driven neuromorphic chips like Intel’s Hala Point stay dark until inputs change instead of ticking every transistor constantly. They shine on sparse sensing and robotics, though mapping mainstream language models onto them remains hard. For cold archives, etched quartz glass (rated past 10,000 years unpowered) and enzyme-based DNA writers aim to retire humming drives, but write speeds and cost per gigabyte still sit far above commercial targets.

Deep in lab research sit laser-beam math cores and probabilistic thermal circuits, narrow tools that still pay laser overhead. One hyped contender fails at the wall plug outright: superconducting chips cooled to 4 kelvin look 20 times better than biology inside the freezer, until refrigeration burns 300 to 1,000 wall watts per watt removed, leaving them well behind a warm skull. Farthest out sits sample-efficient continual learning, finding how to generalize from sparse lived experience without wiping out old skills. There is no honest calendar date for that one.

[[VISUAL 8: Seven-technology readiness ladder — Five horizontal swimlanes (Shipping Now → Early Deployment → Pilot → Lab Research → Far / No Date) plotting all seven paths with short stage tags and honest catches.]]
*Visual 8. Only reduced precision and sparse routing ship broadly today; the deepest efficiency and learning prizes sit years to decades away.*

### What one 20-watt mind unlocks

*Offline pocket AI (1 to 5 watts).* Removes cloud fees, lag, and data uploads, placing a private assistant inside an affordable phone or glasses so a rural student with spotty service gets a free local tutor.

*All-day battery robots (20 watts).* Drops power tethers and hot cooling backpacks, letting practical helpers run full shifts in clinics, farms, workshops, and aging parents’ homes on ordinary batteries.

*Heat-safe brain implants.* Runs comfortably well below healthy tissue’s normal 14-milliwatt-per-cubic-centimeter metabolic baseline, allowing thin medical devices to restore speech, movement, or sight continuously without warming delicate cells.

*Zero-power millennial archives (0 watts, 10,000+ years).* Etched quartz glass and dried DNA vials retire humming backup drives and periodic migrations, preserving family history, civic records, and science archives on an unpowered shelf.

## IV. Thought experiment 2: matching all 8.2 billion humans

Now widen the frame to every person alive on Earth. Look at the ladder below first, before reading a word of explanation.

[[VISUAL 9: Multiplier ladder for all 8.2B humans — Clean logarithmic vertical ladder comparing efficiency multiples needed from GB200 NVL72 racks (39.29 TW) and Vera Rubin racks (21.24 TW) down to: 10.8× (5.9× Rubin) for Earth’s 3.63 TW grid, 240× (130× Rubin) for 164 GW human-brain parity, 629× (340× Rubin) for ~62.5 GW all 2026 data centers (2.6× past biology), 39,290× (21,240× Rubin) for one 1-GW building (164× past biology), and 167M× (90M× Rubin) for Landauer’s 235.4 kW limit (one Vera Rubin rack). Side strip: 705.7 ZB memory (3.92T idling chips vs. 3.28 t pickup truck vs. 1.55 kg in a 1-L bottle). Quiet footnote: 7 W/m² solar = 61% Sahara (Blackwell), 33% (Rubin), 0.25% (bio).]]
*Visual 9. Matching all 8.2 billion minds steps from 10.8 Earth grids today down to all global data centers at 629×, one 1-gigawatt building at 39,290×, and one server rack at physics’ floor.*

Think back to that 100,000-chip Blackwell cluster from the opening: 40,000 brains of math and 18 petabytes of fast built-in RAM, pulling 192 to 211 megawatts (roughly 9.6 to 10.5 million brains of power, or 240 to 264 times worse per unit of math). Scale that exact hardware up to all 8.2 billion humans and reality pushes back fast.

### Limits we hit right away

First, humanity is nowhere near one connected mind. Conscious human output averages about 10 bits per second per person. All 8.2 billion of us acting at once coordinate at just 82 gigabits per second, barely 0.0036 percent of today’s ocean-cable bandwidth (about 27,500 times smaller than the global internet). One hair-thin fiber from Japan clears an entire year of what humanity consciously puts into words in 42.3 minutes. Wiring 8.2 billion brains together directly at internal speed would need a network millions of times larger than today’s internet.

Even ignoring that wiring problem, hardware parity still does not hand us human adaptability. Keeping humanity’s combined 705.7 zettabytes of cortical weights (54 times all persistent digital storage installed on Earth) live in fast built-in RAM would idle 3.92 trillion B200 chips just refreshing fading charges, burning more power than the thinking itself. Real power grids and cooling water draw hard limits, and closed-lab secrecy still keeps frontier training bills hidden from public checks.

### Reading the ladder

Put those limits aside just long enough to read the rungs. Running all 8.2 billion brains in GB200 NVL72 racks today takes 39.29 terawatts (21.24 terawatts on Vera Rubin training racks), while living humanity runs on 164 gigawatts. Every rung measures how much more efficient computing must become to fit inside a real budget.

A 10.8× improvement (5.9× from Rubin) fits inside Earth’s entire 3.63-terawatt electricity grid. Reaching 240× (130× from Rubin) hits human-brain efficiency at 164 gigawatts, just 4.5 percent of Earth’s grid. Reaching 629× (340× from Rubin) packs all 8.2 billion minds inside roughly 62.5 gigawatts, all data centers running worldwide in 2026, making silicon 2.6 times more efficient than biology.

Keep going and the scale gets wild. At 39,290× (21,240× from Rubin), every living mind on Earth fits inside one single 1-gigawatt building, 164 times past biology yet still 4,248 times above physics’ floor. That floor is Landauer’s limit: irreversibly erasing a single yes-or-no bit always sheds a tiny minimum puff of heat. Running all 8.2 billion minds right on that room-temperature floor at 167 million× efficiency (90 million× from Rubin) would pull just 235.4 kilowatts, roughly one single Vera Rubin server rack today.

Memory follows a similar collapse. Those 705.7 zettabytes shrink from 3.92 trillion idling chips down to 3.28 metric tons in proven lab DNA, about the weight of one pickup truck. At the theoretical dry single-strand limit, they weigh 1.55 kilograms in 0.91 liters, fitting inside a 1-liter water bottle. (As a quiet footnote for land area, generating 39.29 terawatts solely from realistic solar farms at 7 watts per square meter would cover 61 percent of the Sahara, Rubin would cover 33 percent, and 164 gigawatts would cover just 0.25 percent.)

### How far past biology unlocks new worlds

*At today’s global data-center power (629×).* Reaching 62.5 gigawatts for 8.2 billion minds lets existing data centers run humanity-scale reasoning continuously without adding a watt to the grid.

*Inside one 1-gigawatt building (240× to 39,290×).* Even at human-brain efficiency (240×), one large power station hosts 50 million human-equivalent minds, or 50,000 thinking a thousand times faster than flesh to finish a year of virtual biology or battery chemistry in a single workday. At 39,290×, an entire hospital network, university, or national lab fits humanity-scale compute in one building, keeping medicine, climate, grids, materials, and math active together without squeezing insights through 10-bit speech.

*At 20 watts beyond Earth’s cables.* Deep-space probes past Mars (beyond Earth’s 20-minute radio lag) and deep-ocean vessels out of radio reach can spot icy canyons, trace thermal plumes, and adapt around faults independently.

[[VISUAL 10: Dual-scale impact — Clean side-by-side comparison showing what unlocks at One 1-GW Building (at 240× bio-eff: 50M minds or 50k at 1,000× speed; at 39,290× eff: all 8.2B minds in one building!) alongside All Global Data Centers (~62.5 GW at 629× eff: humanity-scale continuous reasoning inside today’s DC power) plus 20 W autonomous off-grid probes.]]
*Visual 10. Reaching 240× efficiency turns one power station into 50 million researchers; 629× puts humanity-scale compute inside today’s global data-center footprint.*

*What stays hard.* Cheaper compute usually draws heavier usage, so grids, cooling water, and local substations still feel the squeeze. Physical experiments keep their own clocks: simulated drugs await human trials, and simulated crops wait a growing season. Safety, verification, and learning without forgetting remain hard engineering problems. Physics only tells us how little energy computing can spend; choosing which questions to ask and what evidence to trust remains human judgment.

---

[WEB_DRAWER: White-matter wiring 129–153 light-years (Marner et al. 2003, age 20 vs. age 80) | Landauer ATP/DNA/photon math (28× ATP @ 310 K, 35× DNA copy, 45× 1550 nm photon, 28.7 µW single-brain AAA battery 5.96 yr, exact equations) | Formal citations & derivations moved from main prose (Harris, Jolivet & Attwell 2012 13.62 fJ; 1.86 Ebps·km unrounded; 6ND = 2.14–4.28 pJ/FLOP Hopper band; Epoch AI 8-mo halving 95% CI 5–14 mo; arXiv:2505.09388, 2507.20534, 2512.02556, 2606.19348; Nature Feb 2026 Project Silica; EU AI Act 1e26 FLOPs) | Full 2025–2026 frontier model table (frontier_2026_addendum.json) & networking sensitivity audit (claims_verification_2026.json) | Complete chip & global tables (incl. 100k GB200 NVL72 = 1,389 racks, 40k brains, 191.7–210.8 MW, 9.6–10.5M brains power, 18.0 PB RAM = 209× neocortex), 8.2B vs. 8.3B sensitivity, quantum bounds, FIX-01..FIX-14 audit fixes, 9 open uncertainties & 44+ primary sources]
