// src/components/CommandCenter/__fixtures__/connectionsSample.js
//
// Connections — A SAMPLE IN THE FORM OF THE REAL FILE (src/data/connectionsMap.js): the 28 approved places with the approved drawing's own stand-in
// sentences, sources and companies. IT IS NO SOURCE: the sentences and the companies' lines are made up, or nobody has checked them. The screens were
// built on it, and no file that ships may take it (hub/connectionsData.test.js holds that).
// Changed from the drawing's sample in two ways:
//   - THE ROWS WITHOUT A SOURCE have the made-up one below: in the real file every row has one, so the screens need one path only.
//   - FOUR PLACES HAVE FEWER ROWS, so that the sample holds every case of a place to start from (three rows or more): Pipelines has none, Hospitals one,
//     Nuclear fuel and Business software two. Natural gas's row to Pipelines is still in the list, and no screen shows it.

/** The source of a row that has none in the drawing. */
const MADE_UP = { fact: 'Sample fact.', source: 'Sample', url: 'https://example.com/', day: '2026-12-01' };
const row = (to, say) => ({ to, say, ...MADE_UP });

export const CONNECTIONS_READ_ON = '2027-01-01';

export const PLACES = [
  {
    id: 'chips', name: 'Chips', picture: 'ai-data-center-chips',
    direction: 'Computer chips for AI and data centers', offeredId: 'ai-data-center-chips',
    needs: [
      row('chip-making-machines', 'More chips need more machines to make them.'),
      row('materials-and-gases', 'Chip factories use very clean gases and chemicals.'),
      row('testing-and-packaging', 'Every chip is tested and packed before it ships.'),
      row('design-software', 'Every new chip is drawn with special software first.'),
    ],
    boughtBy: [
      { to: 'data-centers', say: 'AI runs in buildings full of chips.', fact: 'Meta built a switch on chips from Broadcom and Nvidia.', source: 'Meta', url: 'https://engineering.fb.com/2026/10/12/open-source/ocp-summit-2026-powering-ai-with-open-innovations-in-scale-up-scale-out-and-scale-across-networks/', day: '2026-10-12' },
      { to: 'phones', say: 'Every new phone needs a new set of chips.', fact: 'Apple is 10% or more of Qualcomm’s sales.', source: 'Qualcomm’s yearly report', url: 'https://www.sec.gov/Archives/edgar/data/804328/000080432826000128/qcom-20260927.htm', day: '2026-11-04' },
      row('cars', 'Each new car carries more chips.'),
    ],
    goesWith: [
      row('memory', 'Chips that think need chips that remember.'),
      { to: 'fast-links', say: 'Thousands of chips have to talk to each other.', fact: 'Nvidia and Corning expand U.S. fiber production.', source: 'Nvidia', url: 'https://nvidianews.nvidia.com/news/nvidia-and-corning-announce-long-term-partnership-to-strengthen-us-manufacturing-for-ai-infrastructure', day: '2026-05-06' },
      row('cooling', 'Chips run hot, so data centers need more cooling.'),
      row('power-plants', 'AI data centers use a lot of power.'),
    ],
    smaller: [
      { symbol: 'ALGM', name: 'Allegro', does: 'Sensor chips for cars' },
      { symbol: 'RMBS', name: 'Rambus', does: 'Chips that speed up memory' },
      { symbol: 'SMTC', name: 'Semtech', does: 'Chips that carry signals' },
    ],
    big: [{ symbol: 'NVDA', name: 'Nvidia' }, { symbol: 'AVGO', name: 'Broadcom' }, { symbol: 'AMD', name: 'AMD' }],
  },
  {
    id: 'chip-making-machines', name: 'Chip-making machines', picture: 'chip-making-equipment',
    direction: 'Equipment used to make computer chips', offeredId: 'chip-making-equipment',
    needs: [
      row('machine-parts', 'A chip machine is built from thousands of exact parts.'),
      row('materials-and-gases', 'Chip machines run on very clean gases.'),
    ],
    boughtBy: [
      row('chip-factories', 'Every new chip factory is filled with chip machines.'),
      row('memory', 'Memory is made with many of the same machines.'),
    ],
    goesWith: [
      row('testing-and-packaging', 'The same factories buy both kinds of machine.'),
      row('water', 'Chips are washed again and again while they are made.'),
    ],
    smaller: [
      { symbol: 'ONTO', name: 'Onto Innovation', does: 'Checks chips for tiny flaws' },
      { symbol: 'ACLS', name: 'Axcelis', does: 'Shoots atoms into silicon' },
      { symbol: 'ACMR', name: 'ACM Research', does: 'Machines that wash chips' },
    ],
    big: [{ symbol: 'AMAT', name: 'Applied Materials' }, { symbol: 'LRCX', name: 'Lam Research' }, { symbol: 'KLAC', name: 'KLA' }, { symbol: 'ASML', name: 'ASML' }],
  },
  {
    id: 'testing-and-packaging', name: 'Testing and packaging', picture: 'testing',
    direction: 'Testing and packaging of computer chips', offeredId: null,
    needs: [
      row('copper', 'Thin metal wires join a chip to its case.'),
      row('machine-parts', 'Test machines are built from exact parts too.'),
    ],
    boughtBy: [
      row('chip-factories', 'Chip factories send their chips to testing next.'),
      row('chips', 'Every chip is tested and packed before it ships.'),
    ],
    goesWith: [
      row('factory-robots', 'Robots carry the chips from test to test.'),
      row('chip-making-machines', 'The same factories buy both kinds of machine.'),
    ],
    smaller: [
      { symbol: 'AEHR', name: 'Aehr', does: 'Tests chips under heat' },
      { symbol: 'COHU', name: 'Cohu', does: 'Machines that sort and test chips' },
      { symbol: 'FORM', name: 'FormFactor', does: 'Probes that touch each chip' },
    ],
    big: [{ symbol: 'TER', name: 'Teradyne' }, { symbol: 'AMKR', name: 'Amkor' }, { symbol: 'ASX', name: 'ASE' }],
  },
  {
    id: 'materials-and-gases', name: 'Materials and gases', picture: 'industrial-gases-and-chemicals',
    direction: 'Industrial gases and chemicals', offeredId: 'industrial-gases-and-chemicals',
    needs: [
      row('natural-gas', 'Some factory gases are made from natural gas.'),
      row('power-plants', 'Splitting air into its gases takes a lot of power.'),
    ],
    boughtBy: [
      row('chip-factories', 'A chip factory uses clean gases every minute of the day.'),
      row('hospitals', 'Hospitals buy oxygen from gas companies.'),
    ],
    goesWith: [
      row('water', 'A chip factory needs clean gas and clean water side by side.'),
    ],
    smaller: [
      { symbol: 'AXTI', name: 'AXT', does: 'Thin discs that chips start from' },
      { symbol: 'PLAB', name: 'Photronics', does: 'Plates that carry a chip’s pattern' },
      { symbol: 'ENTG', name: 'Entegris', does: 'Filters and very clean chemicals' },
    ],
    big: [{ symbol: 'LIN', name: 'Linde' }, { symbol: 'APD', name: 'Air Products' }, { symbol: 'Q', name: 'Qnity' }],
  },
  {
    id: 'design-software', name: 'Design software', picture: 'design',
    direction: 'Software used to design computer chips', offeredId: null,
    needs: [
      row('data-centers', 'Drawing a new chip takes a huge amount of computing.'),
    ],
    boughtBy: [
      row('chips', 'Every new chip is drawn with special software first.'),
      row('cars', 'Some car makers draw their own chips now.'),
    ],
    goesWith: [
      row('business-software', 'Both are paid for by the year.'),
    ],
    smaller: [],
    big: [{ symbol: 'SNPS', name: 'Synopsys' }, { symbol: 'CDNS', name: 'Cadence' }, { symbol: 'ARM', name: 'Arm' }],
  },
  {
    id: 'memory', name: 'Memory', picture: 'memory',
    direction: 'Memory chips', offeredId: null,
    needs: [
      row('chip-making-machines', 'Memory is made with many of the same machines.'),
      row('materials-and-gases', 'Memory is made with the same clean gases.'),
    ],
    boughtBy: [
      row('data-centers', 'AI needs fast memory right next to every chip.'),
      row('phones', 'Every phone needs memory for photos and apps.'),
      row('cars', 'A car that sees and maps the road has to remember it.'),
    ],
    goesWith: [
      row('chips', 'Chips that think need chips that remember.'),
      row('testing-and-packaging', 'Stacked memory has to be tested layer by layer.'),
    ],
    smaller: [
      { symbol: 'SIMO', name: 'Silicon Motion', does: 'Chips that run memory drives' },
      { symbol: 'RMBS', name: 'Rambus', does: 'Chips that speed up memory' },
    ],
    big: [{ symbol: 'MU', name: 'Micron' }, { symbol: 'SKHY', name: 'SK Hynix' }, { symbol: 'SNDK', name: 'Sandisk' }],
  },
  {
    id: 'fast-links', name: 'Fast links', picture: 'links',
    direction: 'Cables and parts that link data center computers', offeredId: null,
    needs: [
      { to: 'chips', say: 'Thousands of chips have to talk to each other.', fact: 'Nvidia and Corning expand U.S. fiber production.', source: 'Nvidia', url: 'https://nvidianews.nvidia.com/news/nvidia-and-corning-announce-long-term-partnership-to-strengthen-us-manufacturing-for-ai-infrastructure', day: '2026-05-06' },
      row('copper', 'Many short links are still copper wire.'),
    ],
    boughtBy: [
      { to: 'data-centers', say: 'Light in glass cables carries the data between machines.', fact: 'Corning supplies Meta with fiber and cable.', source: 'Corning', url: 'https://www.corning.com/worldwide/en/about-us/news-events/news-releases/2026/01/corning-and-meta-announce-multiyear-up-to-6-billion-agreement-to-accelerate-us-data-center-buildout.html', day: '2026-01-27' },
      row('home-internet', 'Home internet runs on the same kind of glass cable.'),
    ],
    goesWith: [
      row('cooling', 'Faster links run hotter too.'),
      row('building-crews', 'Someone has to lay the cable.'),
    ],
    smaller: [
      { symbol: 'SMTC', name: 'Semtech', does: 'Chips that carry signals' },
      { symbol: 'MTSI', name: 'MACOM', does: 'Chips for light and radio signals' },
      { symbol: 'CRDO', name: 'Credo', does: 'Cables that link computers' },
    ],
    big: [{ symbol: 'AVGO', name: 'Broadcom' }, { symbol: 'GLW', name: 'Corning' }, { symbol: 'ANET', name: 'Arista' }, { symbol: 'LITE', name: 'Lumentum' }],
  },
  {
    id: 'cooling', name: 'Cooling', picture: 'cooling',
    direction: 'Cooling equipment for data centers', offeredId: null,
    needs: [
      row('copper', 'Cooling pipes and coils are made of copper.'),
      row('water', 'Many cooling systems run on water.'),
    ],
    boughtBy: [
      row('data-centers', 'Chips run hot, so data centers need cooling.'),
      row('chip-factories', 'A chip factory has to stay at one temperature.'),
      row('homes', 'New homes come with air conditioning.'),
    ],
    goesWith: [
      row('power-plants', 'Cooling uses a big share of a data center’s power.'),
    ],
    smaller: [
      { symbol: 'AAON', name: 'AAON', does: 'Large cooling units for buildings' },
      { symbol: 'MOD', name: 'Modine', does: 'Cooling units for data centers' },
    ],
    big: [{ symbol: 'VRT', name: 'Vertiv' }, { symbol: 'TT', name: 'Trane' }, { symbol: 'CARR', name: 'Carrier' }],
  },
  {
    id: 'power-plants', name: 'Power plants', picture: 'data-center-electricity',
    direction: 'Electricity supply for data centers', offeredId: 'data-center-electricity',
    needs: [
      row('nuclear-fuel', 'Nuclear plants run on uranium.'),
      row('natural-gas', 'Many power plants burn natural gas.'),
      row('grid-equipment', 'A power plant needs heavy electrical gear to send its power out.'),
    ],
    boughtBy: [
      { to: 'data-centers', say: 'Every data center runs on power, day and night.', fact: 'Constellation sells power to Microsoft for 20 years.', source: 'Constellation', url: 'https://www.constellationenergy.com/news/2024/Constellation-to-Launch-Crane-Clean-Energy-Center-Restoring-Jobs-and-Carbon-Free-Power-to-The-Grid.html', day: '2024-09-20' },
      row('chip-factories', 'A chip factory never switches off its power.'),
      row('cars', 'Electric cars charge from the same plants.'),
    ],
    goesWith: [
      row('power-lines', 'Power has to travel from the plant to you.'),
      row('building-crews', 'Someone has to build the new power plants.'),
    ],
    smaller: [
      { symbol: 'TLN', name: 'Talen', does: 'Runs nuclear and gas plants' },
    ],
    big: [{ symbol: 'CEG', name: 'Constellation' }, { symbol: 'VST', name: 'Vistra' }, { symbol: 'NRG', name: 'NRG' }, { symbol: 'GEV', name: 'GE Vernova' }],
  },
  {
    id: 'cars', name: 'Cars', picture: 'cars-and-electric-vehicles',
    direction: 'Cars and electric vehicles', offeredId: 'cars-and-electric-vehicles',
    needs: [
      row('chips', 'Each new car carries more chips.'),
      row('copper', 'An electric car holds far more copper than a gas car.'),
      row('factory-robots', 'Car factories are full of robots.'),
    ],
    boughtBy: [],
    goesWith: [
      row('power-plants', 'Electric cars charge from the same plants.'),
    ],
    smaller: [
      { symbol: 'RIVN', name: 'Rivian', does: 'Makes electric trucks and vans' },
    ],
    big: [{ symbol: 'TSLA', name: 'Tesla' }, { symbol: 'GM', name: 'GM' }, { symbol: 'F', name: 'Ford' }],
  },
  {
    id: 'phones', name: 'Phones', picture: 'computers-and-phones',
    direction: 'Phones and personal computers', offeredId: null,
    needs: [
      { to: 'chips', say: 'Every new phone needs a new set of chips.', fact: 'Apple is 10% or more of Qualcomm’s sales.', source: 'Qualcomm’s yearly report', url: 'https://www.sec.gov/Archives/edgar/data/804328/000080432826000128/qcom-20260927.htm', day: '2026-11-04' },
      row('memory', 'Every phone needs memory for photos and apps.'),
      row('design-software', 'Every phone chip is drawn with special software.'),
    ],
    boughtBy: [],
    goesWith: [
      row('home-internet', 'A phone is only useful with a network.'),
    ],
    smaller: [
      { symbol: 'SYNA', name: 'Synaptics', does: 'Touch and screen chips' },
      { symbol: 'CRUS', name: 'Cirrus Logic', does: 'Sound chips for phones' },
      { symbol: 'SWKS', name: 'Skyworks', does: 'Radio chips for phones' },
    ],
    big: [{ symbol: 'QCOM', name: 'Qualcomm' }, { symbol: 'AAPL', name: 'Apple' }],
  },
  {
    id: 'data-centers', name: 'Data centers', picture: 'data-centers-and-cell-towers',
    direction: 'Data center and cell tower owners', offeredId: 'data-centers-and-cell-towers',
    needs: [
      { to: 'chips', say: 'AI runs in buildings full of chips.', fact: 'Meta built a switch on chips from Broadcom and Nvidia.', source: 'Meta', url: 'https://engineering.fb.com/2026/10/12/open-source/ocp-summit-2026-powering-ai-with-open-innovations-in-scale-up-scale-out-and-scale-across-networks/', day: '2026-10-12' },
      { to: 'power-plants', say: 'Every data center runs on power, day and night.', fact: 'Constellation sells power to Microsoft for 20 years.', source: 'Constellation', url: 'https://www.constellationenergy.com/news/2024/Constellation-to-Launch-Crane-Clean-Energy-Center-Restoring-Jobs-and-Carbon-Free-Power-to-The-Grid.html', day: '2024-09-20' },
      row('cooling', 'Chips run hot, so data centers need cooling.'),
      { to: 'fast-links', say: 'Light in glass cables carries the data between machines.', fact: 'Corning supplies Meta with fiber and cable.', source: 'Corning', url: 'https://www.corning.com/worldwide/en/about-us/news-events/news-releases/2026/01/corning-and-meta-announce-multiyear-up-to-6-billion-agreement-to-accelerate-us-data-center-buildout.html', day: '2026-01-27' },
    ],
    boughtBy: [
      row('business-software', 'The software companies use at work runs in data centers.'),
    ],
    goesWith: [
      row('building-crews', 'Someone has to build the data centers.'),
      row('grid-equipment', 'Power passes through big electrical boxes before it reaches a computer.'),
      row('home-internet', 'What a data center sends reaches you through your internet line.'),
    ],
    smaller: [
      { symbol: 'APLD', name: 'Applied Digital', does: 'Builds and runs data centers' },
      { symbol: 'IREN', name: 'IREN', does: 'Runs data centers' },
    ],
    big: [{ symbol: 'EQIX', name: 'Equinix' }, { symbol: 'DLR', name: 'Digital Realty' }, { symbol: 'MSFT', name: 'Microsoft' }, { symbol: 'META', name: 'Meta' }],
  },
  {
    id: 'chip-factories', name: 'Chip factories', picture: 'factory',
    direction: 'Factories that make computer chips', offeredId: null,
    needs: [
      row('chip-making-machines', 'Every new chip factory is filled with chip machines.'),
      row('materials-and-gases', 'A chip factory uses clean gases every minute of the day.'),
      row('water', 'Chips are washed with very clean water.'),
      row('power-plants', 'A chip factory never switches off its power.'),
    ],
    boughtBy: [
      row('chips', 'Many chip companies own no factory of their own.'),
    ],
    goesWith: [
      row('building-crews', 'Someone has to build the new factories.'),
      row('testing-and-packaging', 'Chip factories send their chips to testing next.'),
    ],
    smaller: [
      { symbol: 'TSEM', name: 'Tower', does: 'Makes chips for other companies' },
      { symbol: 'GFS', name: 'GlobalFoundries', does: 'Makes chips for cars and phones' },
    ],
    big: [{ symbol: 'TSM', name: 'TSMC' }, { symbol: 'INTC', name: 'Intel' }],
  },
  {
    id: 'machine-parts', name: 'Machine parts', picture: 'parts',
    direction: 'Precision parts for chip-making machines', offeredId: null,
    needs: [
      row('chips', 'Even the machines that make chips need chips.'),
      row('copper', 'Power units are wound with copper.'),
    ],
    boughtBy: [
      row('chip-making-machines', 'A chip machine is built from thousands of exact parts.'),
    ],
    goesWith: [
      row('materials-and-gases', 'Exact parts carry and clean the gases a factory uses.'),
      row('factory-robots', 'Robots move the chips inside the machines.'),
    ],
    smaller: [
      { symbol: 'UCTT', name: 'Ultra Clean', does: 'Gas systems for chip machines' },
      { symbol: 'AEIS', name: 'Advanced Energy', does: 'Power units for chip machines' },
      { symbol: 'MKSI', name: 'MKS', does: 'Controls gas and vacuum' },
    ],
    big: [],
  },
  {
    id: 'grid-equipment', name: 'Grid equipment', picture: 'electric-grid-equipment',
    direction: 'Equipment for the electric grid', offeredId: 'electric-grid-equipment',
    needs: [
      row('copper', 'Every big electrical box is full of copper.'),
    ],
    boughtBy: [
      row('data-centers', 'Power passes through big electrical boxes before it reaches a computer.'),
      row('power-lines', 'Every line begins and ends at grid equipment.'),
      row('homes', 'Every new street of homes needs its own electrical box.'),
    ],
    goesWith: [
      row('building-crews', 'Crews put the heavy electrical gear in place.'),
      row('power-plants', 'A power plant needs heavy electrical gear to send its power out.'),
    ],
    smaller: [
      { symbol: 'POWL', name: 'Powell', does: 'Boxes that switch heavy power' },
      { symbol: 'VMI', name: 'Valmont', does: 'Steel poles for power lines' },
      { symbol: 'NVT', name: 'nVent', does: 'Cases that protect electrical gear' },
    ],
    big: [{ symbol: 'ETN', name: 'Eaton' }, { symbol: 'GEV', name: 'GE Vernova' }, { symbol: 'HUBB', name: 'Hubbell' }],
  },
  {
    id: 'power-lines', name: 'Power lines', picture: 'electric-utilities',
    direction: 'Electric power companies', offeredId: 'electric-utilities',
    needs: [
      row('copper', 'Moving power takes a lot of metal wire.'),
      row('grid-equipment', 'Every line begins and ends at grid equipment.'),
    ],
    boughtBy: [
      row('power-plants', 'Power has to travel from the plant to you.'),
      row('homes', 'Every home hangs on a power line.'),
    ],
    goesWith: [
      row('building-crews', 'Crews build the lines and fix them after storms.'),
    ],
    smaller: [
      { symbol: 'MGEE', name: 'MGE Energy', does: 'Brings power to homes in Wisconsin' },
      { symbol: 'POR', name: 'Portland General', does: 'Brings power to homes in Oregon' },
      { symbol: 'IDA', name: 'Idacorp', does: 'Brings power to homes in Idaho' },
    ],
    big: [{ symbol: 'AEP', name: 'American Electric Power' }, { symbol: 'DUK', name: 'Duke Energy' }, { symbol: 'SO', name: 'Southern Company' }],
  },
  {
    id: 'building-crews', name: 'Building crews', picture: 'building-crews',
    direction: 'Construction of power lines and data centers', offeredId: null,
    needs: [
      row('heavy-machines', 'Big sites need diggers, cranes and lifts.'),
      row('copper', 'Large buildings are wired with copper.'),
    ],
    boughtBy: [
      row('data-centers', 'Someone has to build the data centers.'),
      row('chip-factories', 'Someone has to build the new factories.'),
      row('power-plants', 'Someone has to build the new power plants.'),
    ],
    goesWith: [
      row('power-lines', 'Crews build the lines and fix them after storms.'),
      row('grid-equipment', 'Crews put the heavy electrical gear in place.'),
    ],
    smaller: [
      { symbol: 'MYRG', name: 'MYR Group', does: 'Builds power lines' },
      { symbol: 'PRIM', name: 'Primoris', does: 'Builds power and gas lines' },
      { symbol: 'IESC', name: 'IES Holdings', does: 'Wires large buildings' },
    ],
    big: [{ symbol: 'PWR', name: 'Quanta' }, { symbol: 'MTZ', name: 'MasTec' }, { symbol: 'EME', name: 'EMCOR' }, { symbol: 'FIX', name: 'Comfort Systems' }],
  },
  {
    id: 'heavy-machines', name: 'Heavy machines', picture: 'heavy-machines',
    direction: 'Construction and mining machines', offeredId: null,
    needs: [
      row('chips', 'A modern digger is steered by chips.'),
    ],
    boughtBy: [
      row('building-crews', 'Big sites need diggers, cranes and lifts.'),
      row('copper', 'Mines run on giant trucks and diggers.'),
      row('homes', 'New homes start with a digger.'),
    ],
    goesWith: [
      row('factory-robots', 'Both are steered by the same kind of motors.'),
    ],
    smaller: [
      { symbol: 'TEX', name: 'Terex', does: 'Lifts and work platforms' },
      { symbol: 'OSK', name: 'Oshkosh', does: 'Lifts and heavy trucks' },
    ],
    big: [{ symbol: 'CAT', name: 'Caterpillar' }, { symbol: 'DE', name: 'Deere' }],
  },
  {
    id: 'copper', name: 'Copper', picture: 'copper',
    direction: 'Copper mining', offeredId: null,
    needs: [
      row('heavy-machines', 'Mines run on giant trucks and diggers.'),
    ],
    boughtBy: [
      row('grid-equipment', 'Every big electrical box is full of copper.'),
      row('cars', 'An electric car holds far more copper than a gas car.'),
      row('homes', 'New homes are wired with copper.'),
    ],
    goesWith: [
      row('water', 'A mine needs a lot of water.'),
    ],
    smaller: [
      { symbol: 'ERO', name: 'Ero Copper', does: 'Mines copper in Brazil' },
      { symbol: 'HBM', name: 'Hudbay', does: 'Mines copper in the Americas' },
    ],
    big: [{ symbol: 'FCX', name: 'Freeport' }, { symbol: 'SCCO', name: 'Southern Copper' }, { symbol: 'TECK', name: 'Teck' }],
  },
  {
    id: 'nuclear-fuel', name: 'Nuclear fuel', picture: 'nuclear-power',
    direction: 'Fuel for nuclear plants', offeredId: null,
    needs: [
      row('heavy-machines', 'Uranium is dug out of the ground first.'),
    ],
    boughtBy: [
      row('power-plants', 'Nuclear plants run on uranium.'),
    ],
    goesWith: [],
    smaller: [
      { symbol: 'UEC', name: 'Uranium Energy', does: 'Mines uranium' },
      { symbol: 'LEU', name: 'Centrus', does: 'Turns uranium into fuel' },
    ],
    big: [{ symbol: 'CCJ', name: 'Cameco' }],
  },
  {
    id: 'natural-gas', name: 'Natural gas', picture: 'oil-and-gas-production',
    direction: 'Oil and natural gas production', offeredId: 'oil-and-gas-production',
    needs: [
      row('pipelines', 'Gas reaches the plant through pipes.'),
      row('water', 'Drilling for gas uses a lot of water.'),
    ],
    boughtBy: [
      row('power-plants', 'Many power plants burn natural gas.'),
      row('homes', 'Many homes are heated with gas.'),
      row('materials-and-gases', 'Some factory gases are made from natural gas.'),
    ],
    goesWith: [],
    smaller: [
      { symbol: 'RRC', name: 'Range Resources', does: 'Pumps natural gas' },
      { symbol: 'AR', name: 'Antero', does: 'Pumps natural gas' },
    ],
    big: [{ symbol: 'EQT', name: 'EQT' }, { symbol: 'EXE', name: 'Expand Energy' }],
  },
  {
    id: 'pipelines', name: 'Pipelines', picture: 'oil-and-gas-pipelines',
    direction: 'Pipelines for oil and natural gas', offeredId: 'oil-and-gas-pipelines',
    needs: [],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'KNTK', name: 'Kinetik', does: 'Moves gas in Texas' },
      { symbol: 'DTM', name: 'DT Midstream', does: 'Runs gas pipelines' },
    ],
    big: [{ symbol: 'KMI', name: 'Kinder Morgan' }, { symbol: 'WMB', name: 'Williams' }],
  },
  {
    id: 'water', name: 'Water', picture: 'water-and-waste',
    direction: 'Water supply and water treatment', offeredId: null,
    needs: [
      row('power-plants', 'Pumping water takes a lot of power.'),
    ],
    boughtBy: [
      row('chip-factories', 'Chips are washed with very clean water.'),
      row('homes', 'Every new home needs water.'),
    ],
    goesWith: [
      row('cooling', 'Many cooling systems run on water.'),
    ],
    smaller: [
      { symbol: 'FLS', name: 'Flowserve', does: 'Makes pumps and valves' },
    ],
    big: [{ symbol: 'XYL', name: 'Xylem' }, { symbol: 'ECL', name: 'Ecolab' }],
  },
  {
    id: 'factory-robots', name: 'Factory robots', picture: 'factory-automation',
    direction: 'Factory equipment and automation', offeredId: 'factory-automation',
    needs: [
      row('chips', 'A robot needs chips to see and move.'),
      row('machine-parts', 'Robots move the chips inside the machines.'),
    ],
    boughtBy: [
      row('cars', 'Car factories are full of robots.'),
      row('chip-factories', 'Robots carry the chips through the factory.'),
    ],
    goesWith: [
      row('heavy-machines', 'Both are steered by the same kind of motors.'),
    ],
    smaller: [
      { symbol: 'CGNX', name: 'Cognex', does: 'Cameras that guide robots' },
      { symbol: 'SYM', name: 'Symbotic', does: 'Robots for warehouses' },
    ],
    big: [{ symbol: 'ROK', name: 'Rockwell' }],
  },
  {
    id: 'business-software', name: 'Business software', picture: 'business-software',
    direction: 'Software that companies run their work on', offeredId: 'business-software',
    needs: [
      row('data-centers', 'The software companies use at work runs in data centers.'),
    ],
    boughtBy: [
      row('hospitals', 'Hospitals keep their records in software.'),
    ],
    goesWith: [],
    smaller: [
      { symbol: 'BOX', name: 'Box', does: 'Stores files for companies' },
      { symbol: 'DOCN', name: 'DigitalOcean', does: 'Rents computers to small companies' },
    ],
    big: [{ symbol: 'MSFT', name: 'Microsoft' }, { symbol: 'CRM', name: 'Salesforce' }, { symbol: 'NOW', name: 'ServiceNow' }],
  },
  {
    id: 'homes', name: 'Homes', picture: 'home-building-and-improvement',
    direction: 'Home building and home improvement', offeredId: 'home-building-and-improvement',
    needs: [
      row('copper', 'New homes are wired with copper.'),
      row('grid-equipment', 'Every new street of homes needs its own electrical box.'),
      row('building-crews', 'Someone has to wire the new homes.'),
    ],
    boughtBy: [],
    goesWith: [
      row('cooling', 'New homes come with air conditioning.'),
    ],
    smaller: [
      { symbol: 'TGLS', name: 'Tecnoglass', does: 'Makes windows' },
      { symbol: 'IBP', name: 'Installed Building', does: 'Insulates new homes' },
    ],
    big: [{ symbol: 'DHI', name: 'D.R. Horton' }, { symbol: 'LEN', name: 'Lennar' }, { symbol: 'HD', name: 'Home Depot' }],
  },
  {
    id: 'hospitals', name: 'Hospitals', picture: 'hospitals',
    direction: 'Hospitals and outpatient care', offeredId: null,
    needs: [
      row('business-software', 'Hospitals keep their records in software.'),
    ],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'SGRY', name: 'Surgery Partners', does: 'Runs surgery centers' },
      { symbol: 'ENSG', name: 'Ensign', does: 'Runs nursing homes' },
    ],
    big: [{ symbol: 'HCA', name: 'HCA' }],
  },
  {
    id: 'home-internet', name: 'Home internet', picture: 'mobile-and-home-internet',
    direction: 'Mobile phone and home internet service', offeredId: 'mobile-and-home-internet',
    needs: [
      row('fast-links', 'Home internet runs on the same kind of glass cable.'),
      row('building-crews', 'Someone has to bring the cable to your street.'),
    ],
    boughtBy: [
      row('phones', 'A phone is only useful with a network.'),
    ],
    goesWith: [
      row('data-centers', 'What a data center sends reaches you through your internet line.'),
    ],
    smaller: [],
    big: [{ symbol: 'T', name: 'AT&T' }, { symbol: 'VZ', name: 'Verizon' }, { symbol: 'TMUS', name: 'T-Mobile' }, { symbol: 'CMCSA', name: 'Comcast' }],
  },
];
