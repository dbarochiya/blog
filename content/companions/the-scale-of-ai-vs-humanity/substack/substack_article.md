# The Scale of AI vs. Humanity

*We already know how to build AI at human-brain scale. Doing it without burning hundreds of times more power is the part we haven't figured out.*

*Late 2026 · Sources and interactive calculator live on [dhruvbarochiya.com](https://dhruvbarochiya.com/the-scale-of-ai-vs-humanity/)*

---

I keep running into the same assumption lately: that giant AI data centers have already left the human brain in the dust.

Honestly, if you only look at size, that's fair. Take one 100,000-chip Blackwell cluster built from 1,389 standard GB200 racks. It crunches roughly 40,000 human brains' worth of real arithmetic and holds 18 petabytes of fast built-in RAM, which is over 200 times the memory of one human cortex.

Then look at the electric bill. That exact same cluster pulls 192 to 211 megawatts. That's the power of roughly 9.6 to 10.5 million human brains. So for the same unit of math, we're spending 240 to 264 times more electricity than flesh and bone.

Compare that with a kid figuring out how to catch a thrown ball on a sunny afternoon. A few drops, a quick lunch, an hour outside. Done. Three pounds of wet tissue inside that skull handle gravity, wind, balance, and depth on about 20 watts. Dimmer than a bedroom bulb. Meanwhile, systems pulling city-scale power still get tripped up by basic physical common sense.

Sure, late-2026 silicon already beats us at memorizing trivia, spitting out working code, and blasting light across oceans near vacuum speed. If you want an honest picture of where we actually stand, though, you have to measure four separate things one by one. Where AI wins, where it loses badly, how long catching up might take, and what changes if power finally drops.

## Two ground rules before the numbers

First, everything here counts electricity at the wall plug. Chip makers love quoting peak lab speeds, which look great on a slide deck and fall apart in a real rack. My AI numbers include cooling pumps, power losses, and idle time waiting for data to show up.

Second, nobody actually knows the exact operations per second inside a living brain. Estimates from neuroscientists bounce all over the place, anywhere from 1 quadrillion to 100 quadrillion. I'm using the middle number, 10 quadrillion operations per second, so we have a stable target. Whenever a timeline hinges on that guess, I'll show the low and high ends too.

## Four yardsticks

Raw speed is the least interesting part of how a computing system survives in the wild. Four things matter a lot more: efficiency and heat, memory and storage, communication and speed, and learning.

### 1. Efficiency and heat

Here's the simple split. Efficiency is useful work per watt. Heat density is how much of that power gets crammed into one spot. For humans, that's 20 watts spread across 1.4 liters of brain tissue.

Silicon crushes us on raw math packing. One flagship 2026 chip, NVIDIA's Blackwell B200, fits nearly 79 times more operations per second into each cubic centimeter than mid-range brain tissue.

It also gets surprisingly close on text generation when you serve a crowd at once. Batching dozens of users together splits each pass across everyone, so generating a single word-piece lands around a few joules. That's roughly what you spend speaking a word out loud. The obvious catch is that your 20 watts also keep you breathing, seeing, and standing upright.

Once you run a full workload, though, the gap gets ugly. Matching our middle brain estimate on a standalone B200 takes 3,750 watts at the wall. Picture two hairdryers running at full blast, nonstop, sitting next to a 20-watt bedroom bulb. That's 187.5 times more power per unit of math (and 240 to 264 times more in full GB200 racks). Stuff all that draw into thumbnail-sized chips and you get roughly 4,375 times more heat per cubic centimeter than brain tissue. Blood flow keeps your head cool without a sound. Server racks need pumps and chilled liquid plates just to stay alive.

![Four diverging comparisons against one human brain: ~79x denser raw math, ~1x batched energy per spoken word with a 20 W full-body catch, 187.5x more wall electricity per chip (240–264x GB200 racks), and ~4,375x higher heat density.](./assets/vis01_efficiency_heat.png)
*Visual 1. Silicon packs arithmetic far more tightly than brain tissue, while burning 187.5 times more electricity per chip and releasing 4,375 times more heat per cubic centimeter.*

### 2. Memory and storage

I tripped over this distinction myself the first time I sketched this out, because people casually call three totally different parts of a computer "memory." So let's split them cleanly.

Flash storage (like the drive in your phone or laptop) holds a lot of files, moves slowly, and remembers everything when unplugged. The processor chip is the tiny silicon square doing the actual math. Built-in working RAM is small, blazing-fast memory welded right next to the chip so arithmetic never stalls waiting on a drive. A B200 only packs 180 gigabytes of it (up to 192 GB on some Blackwell variants). And an AI model's "weights" are just the billions or trillions of learned numbers parked inside that RAM.

Now run one human cortex's 86.1 terabytes of connections through three separate tests.

Packing density? Bare flash wins hands down. It beats cortical synapses by roughly 910 to 1,040 times per cubic centimeter. Your whole cortex fits on a single big enterprise SSD with room left over.

Surviving unplugged? Biology flips the table. Flash charges fade over a few years unless you keep powering and rewriting them. Lab DNA packs those exact same 86.1 terabytes into 0.40 milligrams. Smaller than a grain of table salt. Zero watts for over a thousand years. Living cells stitch DNA pretty cheaply; our factory chemistry still burns way too much energy and reagents doing it.

And live working memory? This is where the wheels come off for silicon. People always ask why I mention "478 chips" here instead of flash or RAM alone. Fair question. Flash is slow storage (about 0.70 of a 122.88-terabyte drive, around 74 cubic centimeters). It's not live RAM. If you count bare 36-gigabyte HBM3e RAM cubes by themselves, 86.1 terabytes takes 2,391 cubes. They fit in just 208 cubic centimeters, smaller than a coffee mug (0.15 times the size of a skull), which is genuinely wild. The catch is power: those cubes burn 7.16 kilowatts just sitting idle, refreshing fading charges. That's 358 times a whole 20-watt brain doing nothing. And in real 2026 servers, that fast RAM is welded to each processor at 180 gigabytes per chip. You can't plug it in like laptop sticks, so you end up buying 478 whole B200 chips just to hold one cortex within reach.

![Three hardware icons defining flash storage, processor chip, and built-in working RAM (180 GB per B200), followed by three tests for one 86.1 TB cortex: packing density (910–1,040x), unplugged DNA lifespan (0.40 mg, 0 W, 1,000+ yr), and live RAM (478 chips vs. ~2.8).](./assets/vis02_memory_storage.png)
*Visual 2. Flash wins density and DNA wins unplugged lifespan, while fast working RAM needs 2,391 cubes (7.16 kW idling) welded across 478 chips to hold one cortex’s learned weights close.*

### 3. Communication and speed

Moving a bit one millimeter inside a chip follows completely different physics than firing it under an ocean, so distance splits this in two.

Up close, inside a head or a server rack, biology wins easily. One chemical signal between neighboring brain cells uses around 18 times less energy than an ultra-short silicon bridge between stacked chiplets, and about 37 times less than a standard package link. Once you toss in amortized spike and resting overhead, honest numbers sit around 10 to 37 times cheaper than short copper bridges, 120 to 410 times cheaper than newer co-packaged optics, and 600 to 1,400 times cheaper than older plug-in aisle fiber modules. Still, let's be fair to silicon here. A synapse fires on chance (roughly one time in four at baseline), not as a guaranteed digital 0 or 1, and one full unamortized nerve spike burns about as much energy as a plug-in fiber module.

Stretch the wire across miles and glass wipes the floor with us. Back in May 2025, researchers in Japan pushed 1.02 petabits per second across 1,808 kilometers inside a single hair-thin, 19-core fiber. Looking at bandwidth times distance, that lone glass thread beats the nerve bridge connecting your brain's two halves by roughly 9.22 trillion times, even giving the brain generous credit (200 million axons running 10 bits per second over 10 centimeters). Real cortical neurons fire slower than that, so literature ratios actually stretch anywhere from 6 trillion all the way up to 678 trillion times.

Even there, power keeps it apples to oranges. That Japanese fiber needed 21 active signal boosters along the route, plus racks of lasers and processors pulling undisclosed kilowatts. Your 10-centimeter nerve bridge just runs itself on breakfast.

![Audited distance split centered on 1x human brain: short hops show brain cells 10–37x cheaper than chiplet copper (~18x/37x bare vesicle), 120–410x vs. co-packaged optics, and 600–1,400x vs. plug-in fiber with chance-firing and full-spike caveats; long haul shows 0.125 mm Japanese fiber 6T–678Tx ahead (9.22Tx base) in bandwidth times distance with 21 signal boosters.](./assets/vis03_comm_short_long.png)
*Visual 3. Biology leads short local hops by tens to hundreds of times, while boosted glass fiber dominates long-haul bandwidth times distance by trillions.*

### 4. Learning

Forget the viral myth that kids hear a billion words before they grow up. All-day audio recordings of real children put a teenager's lifetime language diet closer to 100 million to 500 million words, books and screens included. And running a 20-watt brain for eighteen years totals just 3.16 megawatt-hours of electricity.

Compare that with modern AI (full 12-model chart below in Visual 4). Training runs now swallow 15 trillion to 40 trillion tokens, roughly 30,000 to 400,000 times a kid's range. Lean open models like DeepSeek-V3 and V4-Flash sit around 470 to 1,300 times an 18-year brain's energy, while dense Llama 3.1 405B hit 14,329 times. For closed frontier models like Grok 4 and GPT-4.5, independent Epoch AI estimates put them near 70,000 to 143,000 times.

Why estimates instead of receipts? Because after mid-2024, major closed labs basically stopped publishing GPU-hours and power bills. Partly to protect unit economics, partly because reinforcement learning grew past 10 percent of total compute so one pre-training number wouldn't tell the whole story anyway, and partly because smaller shipped models often omit the giant teacher runs used to distill them. Regulators in Europe do get confidential large-model compute filings. The public doesn't.

One quick fix on a stat you see everywhere: people say raw human senses stream 1 billion bits a second (47.3 petabytes over 18 years) versus 62.4 terabytes of text in Llama 3.1, and claim kids "see 759 times more data." That doesn't really hold up byte-for-byte. One minute of raw video dwarfs a novel in file size without carrying more ideas. What 1 billion bits per second actually shows is how brutally your brain throws away noise down to roughly 10 conscious bits a second, while learning physics and cause-and-effect directly from living in the world instead of reading transcripts.

![Log-scale 2024–2026 training energy bar chart tagged Disclosed bills, inferred range, and Epoch AI estimate (470x DeepSeek-V4-Flash up to ~143kx GPT-4.5), plus tokens seen (100M–500M human vs. 14.8T–40T AI, 30k–400kx) and a note explaining why 47.3 PB raw video bytes are not comparable to text.](./assets/vis04_learning_frontier.png)
*Visual 4. Recent frontier training runs roughly 500 to over 140,000 times an 18-year human brain’s electricity, using disclosed bills where available and third-party estimates for closed labs.*

Put all four yardsticks on one line, and here's where late-2026 AI actually lands.

![Diverging scorecard centered on 1x human brain with audited 2026 ranges across all four yardsticks (187.5–264x wall electricity, 30k–400kx tokens).](./assets/vis05_scorecard.png)
*Visual 5. Late-2026 AI leads raw density and boosted long-haul fiber, approaches parity on batched text output, and trails sharply on heat, short wiring, and training energy.*

## Thought experiment 1: matching one human brain

Before reading another sentence, look at what building a single match for one 20-watt brain actually takes on late-2026 silicon.

![Side-by-side To match X you need Y recipe diagram for one mid-range human brain covering ~2.8 B200 chips, 3,750 W two hairdryers, chilled liquid plate heat (4,375x), 478 chips for 180 GB RAM shelves, and ~500–14,300x open (up to ~143,000x closed est.) learning energy.](./assets/vis06_match_one_brain.png)
*Visual 6. One human brain translated into late-2026 silicon across speed, wall power, cooling, live RAM, and training energy.*

That graphic is the whole story in miniature. Raw math isn't the hard part anymore; less than three flagship chips cover it. The trap is efficiency and memory. Power spikes 187.5 times higher. Heat demands cold water plates. Keeping learned weights close blows three chips up to 478. Teaching it burns hundreds to over a hundred thousand lifetimes of brain electricity. And even after you buy, wire, and cool all of it, you still don't get a kid's common sense or ability to pick up a new skill without wiping out old ones.

### How many years are we behind?

Two separate clocks decide when we close that 187.5-fold power gap.

The fast clock mixes modest chip gains with smarter software, which has been halving the compute needed for a fixed task roughly every eight months. Together, they cross the 187.5-fold mark on task-level efficiency around 2030, give or take a couple of years. Just keep the catch in mind: software trims steps taken, not the heat of each transistor switch. Rounding hits a brick wall at 1 bit, and lab prototypes routinely take five to fifteen years to show up across real data-center fleets.

The slow clock tracks raw hardware alone once that one-time precision shrinking runs out. Over the long run, post-Dennard silicon gains roughly 25 to 40 percent a year in efficiency. Ride that curve up to our 10-quadrillion-op/s brain estimate and you hit parity between 2042 and 2050. Pick the low brain estimate and it's 2035 to 2039. Pick the high one and it pushes past 2060.

![Calm 2026–2060 two-clock horizon showing the fast task-level curve bending near ~2030 at the 1-bit limit, the slow raw-hardware band crossing mid-brain efficiency around ~2042–2050 (~2035–2039 low, 2060+ high), and a 5–15 year factory lag band.](./assets/vis07_two_clocks.png)
*Visual 7. Software bends task efficiency near 2030, while raw hardware climbs steadily toward human-brain parity in the 2040s.*

### Seven ways engineers are closing the gap

No single chip wipes out a 187.5-fold gap. Seven different efforts are running side by side, and they aren't anywhere near the same stage of maturity.

Only one is shipping widely right now: lower-precision math and sparse routing. Rounding weights to 4-bit or 3-value steps and waking only a few specialist paths per question saves massive power today, though you can't shrink past 1 bit.

Right behind it, in early deployment, optical links are moving onto chip edges so lasers replace hot copper wires between packages. Yields and laser efficiency will keep ramping through the 2030s. Same general neighborhood: 3D memory stacking and compute-in-memory, going straight after that 478-chip RAM bottleneck by stacking memory atop logic or multiplying weights right inside memory cells. The annoying tax in analog prototypes is converting currents back to digital numbers, which eats 50 to 70 percent of headline lab savings, pushing broad deployment out to roughly 2028 to 2042.

Further back, in pilot and early research, event-driven neuromorphic chips like Intel's Hala Point stay dark until an input actually changes instead of clocking every transistor nonstop. Great for robotics and sensors; still awkward for mainstream language models. On cold storage, laser-etched quartz glass (10,000+ years unpowered) and enzyme-based DNA writers aim to replace spinning drives, though write speed and cost per gigabyte are nowhere near commercial targets yet.

Way back in the lab sit photonic math cores and thermal-noise circuits, clever ideas that still pay steep laser overhead for narrow jobs. One flashy contender actually loses at the wall plug: superconducting chips cooled to 4 kelvin look 20 times better than a brain inside the freezer, until you add the fridge itself burning 300 to 1,000 wall watts for every watt removed. And sitting furthest out, with no honest date attached, is continual sample-efficient learning: teaching a model from sparse lived experience without erasing what it already knew.

![Five horizontal swimlanes from Shipping Now to Far / No Date plotting all seven efficiency technologies with concise stage tags and honest catches.](./assets/vis08_readiness_ladder.png)
*Visual 8. Only reduced precision and sparse routing ship broadly today; the deepest efficiency and learning prizes sit years to decades away.*

### What one 20-watt mind unlocks

*Offline pocket AI (1 to 5 watts).* No cloud fees, no lag, no shipping your private life off to a server hall. A kid in a rural town with spotty internet gets a quiet, capable tutor right inside a cheap phone or pair of glasses.

*All-day battery robots (20 watts).* Lose the power tether and the roaring cooling backpack. Robots in clinics, small farms, workshops, and aging parents' homes can finally work a normal shift on regular batteries.

*Heat-safe brain implants.* Healthy brain tissue already releases about 14 milliwatts of heat per cubic centimeter just being alive. Staying well beneath that baseline lets thin medical implants restore speech, movement, or sight for years without warming delicate cells.

*Zero-power archives (0 watts, 10,000+ years).* Etched quartz plates and dried DNA vials sit dead silent on a shelf with zero copying cycles, retiring humming backup arrays for families, hospitals, and civic archives.

## Thought experiment 2: matching all 8.2 billion humans

Now crank the dial up to everybody on Earth. Glance at the ladder first before reading how we got there.

![Logarithmic power multiplier ladder from GB200 NVL72 racks (39.29 TW) and Vera Rubin (21.24 TW) down through Earths 3.63 TW grid (10.8x / 5.9x), 164 GW bio parity (240x / 130x), ~62.5 GW global 2026 data centers (629x / 340x), one 1-GW building (39,290x / 21,240x), and Landauers 235.4 kW limit (167Mx / 90Mx), plus 705.7 ZB memory silhouettes and a quiet Sahara footnote.](./assets/vis09_multiplier_ladder.png)
*Visual 9. Matching all 8.2 billion minds steps from 10.8 Earth grids today down to all global data centers at 629×, one 1-gigawatt building at 39,290×, and one server rack at physics’ floor.*

Go back to that 100,000-chip Blackwell cluster from the top of this post: 40,000 brains of math, 18 petabytes of fast RAM, 192 to 211 megawatts of power (9.6 to 10.5 million brains' worth, 240 to 264 times worse per unit of math). Multiply that setup up to 8.2 billion people and physics hits back hard.

### The catches right up front

First, we aren't actually one fused mind. Conscious human output averages around 10 bits per second per person. All 8.2 billion of us talking, typing, and deciding at once coordinate at just 82 gigabits per second. That's 0.0036 percent of today's ocean-cable bandwidth, roughly 27,500 times smaller than the internet. One hair-thin fiber from Japan clears a whole year of conscious human output in 42.3 minutes. Wiring every brain directly at internal speed would need a network millions of times bigger than the internet we have.

Second, hardware parity still wouldn't magically create human judgment or common sense. And keeping all 705.7 zettabytes of human cortical weights (54 times every persistent drive installed on Earth) live in fast built-in RAM would idle 3.92 trillion B200 chips just refreshing charge, burning more power than the thinking itself. Add real grid limits, cooling water, and closed-lab secrecy, and you see why nobody is building this anytime soon.

### Walking down the ladder

Ignore the wiring hurdle for a second just to read the power rungs. Matching all 8.2 billion brains on today's GB200 NVL72 racks takes 39.29 terawatts (21.24 terawatts on Vera Rubin training racks). Actual living humanity runs on 164 gigawatts.

Make computing 10.8 times more efficient (5.9× from Rubin) and we fit inside Earth's entire 3.63-terawatt electricity grid. Hit 240× (130× from Rubin) and we match human-brain efficiency at 164 gigawatts, just 4.5 percent of Earth's grid. Hit 629× (340× from Rubin) and every living mind on Earth fits inside roughly 62.5 gigawatts, which is about all data centers running worldwide in 2026. That's 2.6 times past biology.

Keep going and the numbers get surreal. At 39,290× (21,240× from Rubin), all 8.2 billion minds fit inside one single 1-gigawatt building, 164 times past biology yet still 4,248 times above physics' hard floor. That floor is Landauer's limit: erasing one yes-or-no bit always sheds a tiny puff of heat. If every mind on Earth ran right on that room-temperature floor (167 million× past GB200, 90 million× past Rubin), the whole planet's brainpower would pull 235.4 kilowatts. Roughly one Vera Rubin server rack standing today.

Memory shrinks just as absurdly. Those 705.7 zettabytes drop from 3.92 trillion idling chips to 3.28 metric tons in lab DNA, around the weight of one pickup truck. At the theoretical dry single-strand limit, it's 1.55 kilograms in 0.91 liters. Fits inside a 1-liter water bottle. (Just for land perspective: powering 39.29 terawatts strictly with realistic 7-watt-per-square-meter solar farms takes 61 percent of the Sahara. Vera Rubin takes 33 percent. Bio-efficient 164 gigawatts takes 0.25 percent.)

### What those rungs actually unlock

*At today's global data-center footprint (629×).* All 62.5 gigawatts running today could power humanity-scale reasoning around the clock without adding a single extra watt to the grid.

*Inside one 1-gigawatt building (240× to 39,290×).* Even at human-brain efficiency (240×), one large power station holds 50 million human-equivalent minds, or 50,000 thinking a thousand times faster than flesh, finishing a year of virtual biology or battery chemistry in one workday. Push all the way to 39,290× and one hospital network, university, or national lab holds an 8.2-billion-mind equivalent inside a single building, keeping medicine, climate, grids, materials, and math connected without squeezing everything through 10 bits per second of speech.

*At 20 watts beyond Earth's cables.* Probes past Mars sit behind a 20-minute radio lag, and deep-ocean craft lose radio entirely under miles of water. A 20-watt mind powered by sunlight or decaying isotopes spots canyons, tracks thermal plumes, and recovers from faults on its own.

![Side-by-side impact view for One 1-GW Data Center (50M minds or 50k at 1,000x speed at 240x; all 8.2B minds at 39,290x) and All Global Data Centers (~62.5 GW at 629x), plus 20 W autonomous off-grid probes.](./assets/vis10_dual_scale_unlock.png)
*Visual 10. Reaching 240× efficiency turns one power station into 50 million researchers; 629× puts humanity-scale compute inside today’s global data-center footprint.*

*What still won't change.* Cheaper compute almost always invites way more demand, so grids, substations, and cooling water keep feeling the squeeze. Physical experiments still take real time: simulated drugs wait on human trials, and simulated crops wait for a growing season. Safety, verification, and learning without forgetting remain stubborn engineering problems. Physics only sets the floor on how little energy a thought can cost. Deciding what to ask, and what to trust once you get an answer, is still on us.

---

*[Open the interactive version on dhruvbarochiya.com](https://dhruvbarochiya.com/the-scale-of-ai-vs-humanity/#sec-appendix) for the live calculator, full 2025–2026 model table, networking audit notes, and all 44 sources.*
