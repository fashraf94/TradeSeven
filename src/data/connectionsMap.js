// src/data/connectionsMap.js
//
// MADE BY scripts/connections/build.mjs FROM scripts/connections/record.json, scripts/connections/list.json AND
// scripts/connections/places.json.
// NOBODY EDITS THIS FILE BY HAND: change the record, then run `node scripts/connections/build.mjs --write`.
// `node scripts/connections/build.mjs --check` reads a hand edit as a difference.
//
// Connections: a place, and what is tied to it. Each place has its rows in three groups (`needs`: what this place
// buys, uses or runs on; `boughtBy`: who buys, uses or runs on it; `goesWith`: the two are used, bought, sold or built
// together, or one of them uses the other) and its companies (`smaller`: the smallest first; `big`: the biggest first;
// no company changes sides). A group holds at most four rows. A row is there only with a source:
// `say` is the sentence, `fact` what the source says, `source` its name, `url` its link, and `day` the day of the
// page, not of the fact. A pair of places has one sentence on both its maps. A gap is a good result: a group, or a
// place's companies, can be empty.

export const CONNECTIONS_READ_ON = '2026-12-31'; // the run's day; null while no row has been read

export const PLACES = [
  {
    id: 'chips',
    name: 'Chips',
    picture: 'ai-data-center-chips',
    direction: 'Computer chips for AI and data centers',
    offeredId: 'ai-data-center-chips',
    needs: [
      { to: 'chip-factories', say: 'AI chips are built in chip factories run by other companies.', fact: 'TSMC makes the graphics processors and central processors from Nvidia, AMD and Broadcom.', source: 'CNBC', day: '2026-10-15', url: 'https://www.cnbc.com/2026/10/15/nvidia-apple-broadcom-in-fierce-battle-to-make-chips-at-tsmc.html' },
      { to: 'design-software', say: 'Companies that make AI chips use special software to design them.', fact: 'Synopsys\'s CEO says every designer inside Nvidia uses its software to design chips.', source: 'CNBC', day: '2024-03-20', url: 'https://www.cnbc.com/2024/03/19/ceo-explains-why-synopsys-is-mission-critical-to-designing-chips.html' },
      { to: 'materials-and-gases', say: 'Making chips takes very pure gases and chemicals.', fact: 'Air Liquide supplies the ultra-pure gases and advanced materials needed to produce chips.', source: 'Air Liquide', day: '2025-06-27', url: 'https://www.airliquide.com/stories/innovation/semiconductors-all-you-need-know-about-air-liquides-role-7-questions' },
      { to: 'chip-making-machines', say: 'Chip makers need special machines to build their chips.', fact: 'Applied Materials says it makes wafer fabrication tools its customers need to manufacture semiconductors.', source: 'Applied Materials', day: '2026-12-11', url: 'https://www.sec.gov/Archives/edgar/data/6951/000162828026078645/amat-20261025.htm' },
    ],
    boughtBy: [
      { to: 'data-centers', say: 'Data centers buy chips to do their computing.', fact: 'AMD says hyperscale data centers purchase a substantial portion of its data center products.', source: 'AMD', day: '2024-01-31', url: 'https://ir.amd.com/financial-information/sec-filings/content/0000002488-24-000012/amd-20231230.htm' },
      { to: 'cars', say: 'Some car makers use new computer chips in their cars.', fact: 'Rivian redesigned its R1 pickup and SUV using Nvidia chips.', source: 'CNBC', day: '2024-06-06', url: 'https://www.cnbc.com/2024/06/06/rivian-r1-pickup-suv-redesigned.html' },
    ],
    goesWith: [
      { to: 'memory', say: 'AI chips work side by side with memory chips.', fact: 'Micron\'s HBM3E memory is integrated into AMD\'s Instinct MI350 Series GPUs.', source: 'Micron', day: '2025-06-12', url: 'https://micron.gcs-web.com/news-releases/news-release-details/micron-hbm-designed-leading-amd-ai-platform' },
    ],
    smaller: [
      { symbol: 'MXL', name: 'MaxLinear', does: 'Chips that send data through networks' },
      { symbol: 'RMBS', name: 'Rambus', does: 'Chips that work with memory' },
      { symbol: 'SMTC', name: 'Semtech', does: 'Chips that send data over cables' },
    ],
    big: [
      { symbol: 'NVDA', name: 'Nvidia' },
      { symbol: 'AVGO', name: 'Broadcom' },
      { symbol: 'AMD', name: 'AMD' },
    ],
  },
  {
    id: 'chip-making-machines',
    name: 'Chip-making machines',
    picture: 'chip-making-equipment',
    direction: 'Equipment used to make computer chips',
    offeredId: 'chip-making-equipment',
    needs: [
      { to: 'machine-parts', say: 'Some chip-making machines are built with parts from other suppliers.', fact: 'Ultra Clean Holdings makes components, parts and subsystems for semiconductor capital equipment.', source: 'Ultra Clean Holdings', day: '2026-02-23', url: 'https://www.sec.gov/Archives/edgar/data/1275014/000162828026010744/uctt-20251226.htm' },
      { to: 'materials-and-gases', say: 'Chip-making machines use special gases to do their work.', fact: 'Entegris says hydrogen halide gases are indispensable in semiconductor manufacturing processes.', source: 'Entegris', day: '2026-03-24', url: 'https://blog.entegris.com/hydrogen-halides-in-semiconductor-manufacturing-three-gases-three-distinct-challenges-and-solutions' },
    ],
    boughtBy: [
      { to: 'chips', say: 'Chip makers need special machines to build their chips.', fact: 'Applied Materials says it makes wafer fabrication tools its customers need to manufacture semiconductors.', source: 'Applied Materials', day: '2026-12-11', url: 'https://www.sec.gov/Archives/edgar/data/6951/000162828026078645/amat-20261025.htm' },
      { to: 'chip-factories', say: 'Chip factories buy their tools from equipment makers.', fact: 'Samsung, SK hynix, Kioxia, and Micron are named as Lam customers making memory chips.', source: 'Lam Research', day: '2024-08-15', url: 'https://newsroom.lamresearch.com/difference-between-memory-foundry-logic-markets' },
      { to: 'memory', say: 'Memory makers buy the machines that make their chips.', fact: 'Lam Research\'s customers include leading semiconductor memory makers, as its 10-K states.', source: 'Lam Research', day: '2025-08-11', url: 'https://www.sec.gov/Archives/edgar/data/707549/000070754925000075/lrcx-20250629.htm' },
      { to: 'testing-and-packaging', say: 'Some chip packaging companies buy machines from chip-tool makers.', fact: 'Kulicke and Soffa sells assembly equipment to outsourced semiconductor assembly and test providers.', source: 'Kulicke & Soffa', day: '2026-11-19', url: 'https://www.sec.gov/Archives/edgar/data/56978/000005697826000040/klic-20261003.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'ACMR', name: 'ACM Research', does: 'Machines that clean chip wafers' },
      { symbol: 'ACLS', name: 'Axcelis', does: 'Machines that add ions to chip wafers' },
      { symbol: 'ONTO', name: 'Onto Innovation', does: 'Machines that measure and check chips' },
    ],
    big: [
      { symbol: 'ASML', name: 'ASML' },
      { symbol: 'AMAT', name: 'Applied Materials' },
      { symbol: 'LRCX', name: 'Lam Research' },
      { symbol: 'KLAC', name: 'KLA' },
    ],
  },
  {
    id: 'testing-and-packaging',
    name: 'Testing and packaging',
    picture: 'testing',
    direction: 'Testing and packaging of computer chips',
    offeredId: null,
    needs: [
      { to: 'chip-making-machines', say: 'Some chip packaging companies buy machines from chip-tool makers.', fact: 'Kulicke and Soffa sells assembly equipment to outsourced semiconductor assembly and test providers.', source: 'Kulicke & Soffa', day: '2026-11-19', url: 'https://www.sec.gov/Archives/edgar/data/56978/000005697826000040/klic-20261003.htm' },
      { to: 'copper', say: 'Chip packaging companies buy copper as a raw material.', fact: 'Amkor is a large buyer of gold and other commodity materials, including copper.', source: 'Amkor Technology', day: '2025-07-29', url: 'https://www.sec.gov/Archives/edgar/data/1047127/000104712725000168/amkr-20250630.htm' },
      { to: 'machine-parts', say: 'Some machine parts go into tools that test and package chips.', fact: 'Advanced Energy\'s semiconductor products are used in back-end test and packaging applications.', source: 'Advanced Energy', day: '2024-02-20', url: 'https://www.sec.gov/Archives/edgar/data/927003/000092700324000003/aeis-20231231x10k.htm' },
    ],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'AEHR', name: 'Aehr', does: 'Machines that test chips under stress' },
      { symbol: 'COHU', name: 'Cohu', does: 'Machines that handle and test chips' },
      { symbol: 'FORM', name: 'FormFactor', does: 'Tools that touch and test chips' },
    ],
    big: [
      { symbol: 'ASX', name: 'ASE' },
      { symbol: 'TER', name: 'Teradyne' },
      { symbol: 'AMKR', name: 'Amkor' },
    ],
  },
  {
    id: 'materials-and-gases',
    name: 'Materials and gases',
    picture: 'industrial-gases-and-chemicals',
    direction: 'Industrial gases and chemicals',
    offeredId: 'industrial-gases-and-chemicals',
    needs: [
      { to: 'power-plants', say: 'Making industrial gases takes a lot of electricity.', fact: 'Air Products says electricity is the largest cost in making atmospheric gases.', source: 'Air Products', day: '2025-11-20', url: 'https://www.sec.gov/Archives/edgar/data/2969/000000296925000055/R36.htm' },
      { to: 'natural-gas', say: 'Some industrial gases are made from natural gas.', fact: 'Linde\'s 10-K says most of its conventional hydrogen comes from natural gas.', source: 'Linde', day: '2025-02-26', url: 'https://www.sec.gov/Archives/edgar/data/1707925/000162828025007990/lin-20241231.htm' },
    ],
    boughtBy: [
      { to: 'chip-factories', say: 'Some chip factories get their gases from plants on site.', fact: 'Linde supplies Samsung\'s Pyeongtaek semiconductor complex through multiple on-site gas facilities.', source: 'Linde', day: '2025-04-29', url: 'https://www.linde.com/news-and-media/2025/linde-to-expand-supply-of-industrial-gases-to-samsung-in-south-korea' },
      { to: 'hospitals', say: 'Hospitals get the gases they need for patient care from gas makers.', fact: 'Air Liquide supplies medical gases and related services to 20,000 hospitals and clinics.', source: 'Air Liquide', day: '2024-03-27', url: 'https://www.airliquide.com/stories/healthcare/true-partner-always-there' },
      { to: 'chips', say: 'Making chips takes very pure gases and chemicals.', fact: 'Air Liquide supplies the ultra-pure gases and advanced materials needed to produce chips.', source: 'Air Liquide', day: '2025-06-27', url: 'https://www.airliquide.com/stories/innovation/semiconductors-all-you-need-know-about-air-liquides-role-7-questions' },
      { to: 'chip-making-machines', say: 'Chip-making machines use special gases to do their work.', fact: 'Entegris says hydrogen halide gases are indispensable in semiconductor manufacturing processes.', source: 'Entegris', day: '2026-03-24', url: 'https://blog.entegris.com/hydrogen-halides-in-semiconductor-manufacturing-three-gases-three-distinct-challenges-and-solutions' },
    ],
    goesWith: [
      { to: 'machine-parts', say: 'Special parts carry gases and chemicals through chip-making machines.', fact: 'Ultra Clean Holdings makes gas delivery systems and chemical delivery modules for chip tools.', source: 'Ultra Clean Holdings', day: '2026-02-23', url: 'https://www.sec.gov/Archives/edgar/data/1275014/000162828026010744/uctt-20251226.htm' },
    ],
    smaller: [
      { symbol: 'AXTI', name: 'AXT', does: 'Base wafers and raw materials for chips' },
      { symbol: 'ENTG', name: 'Entegris', does: 'Pure chemicals and filters for chips' },
    ],
    big: [
      { symbol: 'LIN', name: 'Linde' },
      { symbol: 'APD', name: 'Air Products' },
      { symbol: 'Q', name: 'Qnity' },
    ],
  },
  {
    id: 'design-software',
    name: 'Design software',
    picture: 'design',
    direction: 'Software used to design computer chips',
    offeredId: null,
    needs: [
      { to: 'data-centers', say: 'Chip design software can run on computers in data centers.', fact: 'Synopsys describes chip design teams running EDA jobs on on-premises data centers.', source: 'Synopsys Blog', day: '2024-03-20', url: 'https://www.synopsys.com/blogs/chip-design/eda-workloads-hybrid-cloud-solution.html' },
    ],
    boughtBy: [
      { to: 'chips', say: 'Companies that make AI chips use special software to design them.', fact: 'Synopsys\'s CEO says every designer inside Nvidia uses its software to design chips.', source: 'CNBC', day: '2024-03-20', url: 'https://www.cnbc.com/2024/03/19/ceo-explains-why-synopsys-is-mission-critical-to-designing-chips.html' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'PDFS', name: 'PDF Solutions', does: 'Software for chip makers' },
    ],
    big: [
      { symbol: 'SNPS', name: 'Synopsys' },
      { symbol: 'CDNS', name: 'Cadence' },
    ],
  },
  {
    id: 'memory',
    name: 'Memory',
    picture: 'memory',
    direction: 'Memory chips',
    offeredId: null,
    needs: [
      { to: 'chip-making-machines', say: 'Memory makers buy the machines that make their chips.', fact: 'Lam Research\'s customers include leading semiconductor memory makers, as its 10-K states.', source: 'Lam Research', day: '2025-08-11', url: 'https://www.sec.gov/Archives/edgar/data/707549/000070754925000075/lrcx-20250629.htm' },
    ],
    boughtBy: [
      { to: 'data-centers', say: 'Some memory chips are made for data centers.', fact: 'Micron runs a business unit focused on memory for data center customers.', source: 'Micron', day: '2026-10-09', url: 'https://www.sec.gov/Archives/edgar/data/723125/000072312526000023/R26.htm' },
      { to: 'phones', say: 'Phone makers buy memory chips for their phones.', fact: 'Micron sells NAND and DRAM memory products into the smartphone market.', source: 'Micron', day: '2024-10-04', url: 'https://www.sec.gov/Archives/edgar/data/723125/000072312524000027/mu-20240829.htm' },
      { to: 'cars', say: 'Some memory chips are made for use in cars.', fact: 'Micron Technology is the world\'s leading supplier of memory chips for automobiles.', source: 'Syracuse.com', day: '2025-10-30', url: 'https://www.syracuse.com/micron/2025/10/microns-little-known-dominance-it-leads-the-world-in-memory-chips-for-autos.html' },
    ],
    goesWith: [
      { to: 'chips', say: 'AI chips work side by side with memory chips.', fact: 'Micron\'s HBM3E memory is integrated into AMD\'s Instinct MI350 Series GPUs.', source: 'Micron', day: '2025-06-12', url: 'https://micron.gcs-web.com/news-releases/news-release-details/micron-hbm-designed-leading-amd-ai-platform' },
    ],
    smaller: [
      { symbol: 'PENG', name: 'Penguin Solutions', does: 'Memory modules for computers' },
      { symbol: 'SIMO', name: 'Silicon Motion', does: 'Chips that control flash memory' },
      { symbol: 'RMBS', name: 'Rambus', does: 'Chips that work with memory' },
    ],
    big: [
      { symbol: 'SKHY', name: 'SK Hynix' },
      { symbol: 'MU', name: 'Micron' },
      { symbol: 'SNDK', name: 'Sandisk' },
    ],
  },
  {
    id: 'fast-links',
    name: 'Fast links',
    picture: 'links',
    direction: 'Cables and parts that link data center computers',
    offeredId: null,
    needs: [
      { to: 'copper', say: 'Some of the cables that join computers are made of copper.', fact: 'Credo\'s interconnect products for data infrastructure include copper as well as optical ones.', source: 'Credo', day: '2026-06-15', url: 'https://www.sec.gov/Archives/edgar/data/1807794/000162828026043303/crdo-20260502.htm' },
    ],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'SMTC', name: 'Semtech', does: 'Chips that send data over cables' },
      { symbol: 'CRDO', name: 'Credo', does: 'Active cables and link chips' },
      { symbol: 'MTSI', name: 'MACOM', does: 'Chips for telecom and data centers' },
    ],
    big: [
      { symbol: 'AVGO', name: 'Broadcom' },
      { symbol: 'GLW', name: 'Corning' },
      { symbol: 'LITE', name: 'Lumentum' },
    ],
  },
  {
    id: 'cooling',
    name: 'Cooling',
    picture: 'cooling',
    direction: 'Cooling equipment for data centers',
    offeredId: null,
    needs: [
      { to: 'water', say: 'Some cooling systems use water to carry the heat away.', fact: 'Microsoft says datacenters primarily use water for cooling and humidification.', source: 'Microsoft', day: '2024-07-25', url: 'https://www.microsoft.com/en-us/microsoft-cloud/blog/2024/07/25/sustainable-by-design-transforming-datacenter-water-efficiency/' },
      { to: 'power-plants', say: 'Cooling uses a big part of a data center\'s electricity.', fact: 'PNNL says data centers spend about 20-40 percent of their energy on cooling.', source: 'PNNL', day: '2026-06-10', url: 'https://www.pnnl.gov/news-media/everything-you-need-know-about-building-data-centers-one-place' },
    ],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'AAON', name: 'AAON', does: 'Cooling and heating units for buildings' },
      { symbol: 'SPXC', name: 'SPX', does: 'Cooling and heating equipment' },
      { symbol: 'MOD', name: 'Modine', does: 'Cooling units for data centers' },
    ],
    big: [
      { symbol: 'TT', name: 'Trane' },
      { symbol: 'VRT', name: 'Vertiv' },
      { symbol: 'CARR', name: 'Carrier' },
    ],
  },
  {
    id: 'power-plants',
    name: 'Power plants',
    picture: 'data-center-electricity',
    direction: 'Electricity supply for data centers',
    offeredId: 'data-center-electricity',
    needs: [
      { to: 'nuclear-fuel', say: 'Nuclear plants run on fuel that power companies buy.', fact: 'Utilities around the world use Cameco\'s products to generate nuclear electricity.', source: 'Cameco', day: '2026-11-05', url: 'https://www.sec.gov/Archives/edgar/data/1009001/000119312526449410/d185590df10.htm' },
      { to: 'natural-gas', say: 'Some power plants burn natural gas to make electricity.', fact: 'Vistra\'s power fleet includes 23 CCGT facilities fueled by natural gas.', source: 'Vistra', day: '2025-02-28', url: 'https://investor.vistracorp.com/sec-filings/all-sec-filings/content/0001692819-25-000013/vistra-20241231.htm' },
      { to: 'grid-equipment', say: 'Power plants need grid hardware to send their electricity out.', fact: 'Transformers step up voltage from power plants to transmission lines.', source: 'NRG Energy', day: '2025-08-13', url: 'https://www.nrg.com/en/insights/energy-education/navigating-the-impact-of-load-growth' },
      { to: 'building-crews', say: 'Building crews put up power lines and power plants.', fact: 'Quanta builds electric power transmission networks, substations, and gas power generation facilities.', source: 'Quanta Services', day: '2026-04-30', url: 'https://www.sec.gov/Archives/edgar/data/1050915/000105091526000016/pwr-20260331.htm' },
    ],
    boughtBy: [
      { to: 'chip-factories', say: 'Some chip makers use a huge amount of electricity.', fact: 'TSMC used 24.78 billion kWh in 2023, 8.9% of Taiwan\'s power.', source: 'CommonWealth Magazine', day: '2024-08-28', url: 'https://english.cw.com.tw/article/article.action?id=3766' },
      { to: 'materials-and-gases', say: 'Making industrial gases takes a lot of electricity.', fact: 'Air Products says electricity is the largest cost in making atmospheric gases.', source: 'Air Products', day: '2025-11-20', url: 'https://www.sec.gov/Archives/edgar/data/2969/000000296925000055/R36.htm' },
    ],
    goesWith: [
      { to: 'cooling', say: 'Cooling uses a big part of a data center\'s electricity.', fact: 'PNNL says data centers spend about 20-40 percent of their energy on cooling.', source: 'PNNL', day: '2026-06-10', url: 'https://www.pnnl.gov/news-media/everything-you-need-know-about-building-data-centers-one-place' },
      { to: 'power-lines', say: 'Power lines carry electricity away from the power plants.', fact: 'Duke Energy says power plants send electricity through power lines to substations.', source: 'Duke Energy', day: '2025-07-16', url: 'https://safety.duke-energy.com/schools/kids/66410-electrical-safety-smart/66411-travels-of-electricity/' },
    ],
    smaller: [
      { symbol: 'CWEN', name: 'Clearway', does: 'Wind, solar and gas power plants' },
      { symbol: 'ORA', name: 'Ormat', does: 'Power plants run on heat from the earth' },
      { symbol: 'TLN', name: 'Talen', does: 'Nuclear and gas power plants' },
    ],
    big: [
      { symbol: 'CEG', name: 'Constellation' },
      { symbol: 'VST', name: 'Vistra' },
      { symbol: 'NRG', name: 'NRG' },
    ],
  },
  {
    id: 'cars',
    name: 'Cars',
    picture: 'cars-and-electric-vehicles',
    direction: 'Cars and electric vehicles',
    offeredId: 'cars-and-electric-vehicles',
    needs: [
      { to: 'chips', say: 'Some car makers use new computer chips in their cars.', fact: 'Rivian redesigned its R1 pickup and SUV using Nvidia chips.', source: 'CNBC', day: '2024-06-06', url: 'https://www.cnbc.com/2024/06/06/rivian-r1-pickup-suv-redesigned.html' },
    ],
    boughtBy: [],
    goesWith: [
      { to: 'memory', say: 'Some memory chips are made for use in cars.', fact: 'Micron Technology is the world\'s leading supplier of memory chips for automobiles.', source: 'Syracuse.com', day: '2025-10-30', url: 'https://www.syracuse.com/micron/2025/10/microns-little-known-dominance-it-leads-the-world-in-memory-chips-for-autos.html' },
    ],
    smaller: [
      { symbol: 'LCID', name: 'Lucid', does: 'Electric cars' },
      { symbol: 'BLBD', name: 'Blue Bird', does: 'School buses, some of them electric' },
      { symbol: 'RIVN', name: 'Rivian', does: 'Electric trucks, SUVs and vans' },
    ],
    big: [
      { symbol: 'TSLA', name: 'Tesla' },
      { symbol: 'GM', name: 'GM' },
      { symbol: 'F', name: 'Ford' },
    ],
  },
  {
    id: 'phones',
    name: 'Phones',
    picture: 'computers-and-phones',
    direction: 'Phones and personal computers',
    offeredId: null,
    needs: [
      { to: 'chip-factories', say: 'The chips in some phones are made at big chip factories.', fact: 'Telegraph reports TSMC has made Apple\'s iPhone A-series chips for a decade.', source: 'The Telegraph', day: '2024-09-23', url: 'https://www.telegraph.co.uk/business/2024/09/23/iphone-domino-effect-risks-leaving-taiwan-beijing-mercy/' },
      { to: 'memory', say: 'Phone makers buy memory chips for their phones.', fact: 'Micron sells NAND and DRAM memory products into the smartphone market.', source: 'Micron', day: '2024-10-04', url: 'https://www.sec.gov/Archives/edgar/data/723125/000072312524000027/mu-20240829.htm' },
    ],
    boughtBy: [],
    goesWith: [
      { to: 'home-internet', say: 'Some phone companies sell phones too.', fact: 'Verizon sells wireless devices and accessories under its brand and other brands.', source: 'Verizon', day: '2025-12-31', url: 'https://www.sec.gov/Archives/edgar/data/732712/000073271226000007/R31.htm' },
    ],
    smaller: [
      { symbol: 'CRUS', name: 'Cirrus Logic', does: 'Sound chips for phones' },
      { symbol: 'SWKS', name: 'Skyworks', does: 'Wireless chips for phones' },
    ],
    big: [
      { symbol: 'AAPL', name: 'Apple' },
      { symbol: 'DELL', name: 'Dell' },
      { symbol: 'QCOM', name: 'Qualcomm' },
      { symbol: 'HPQ', name: 'HP' },
    ],
  },
  {
    id: 'data-centers',
    name: 'Data centers',
    picture: 'data-centers-and-cell-towers',
    direction: 'Data center and cell tower owners',
    offeredId: 'data-centers-and-cell-towers',
    needs: [
      { to: 'chips', say: 'Data centers buy chips to do their computing.', fact: 'AMD says hyperscale data centers purchase a substantial portion of its data center products.', source: 'AMD', day: '2024-01-31', url: 'https://ir.amd.com/financial-information/sec-filings/content/0000002488-24-000012/amd-20231230.htm' },
    ],
    boughtBy: [
      { to: 'design-software', say: 'Chip design software can run on computers in data centers.', fact: 'Synopsys describes chip design teams running EDA jobs on on-premises data centers.', source: 'Synopsys Blog', day: '2024-03-20', url: 'https://www.synopsys.com/blogs/chip-design/eda-workloads-hybrid-cloud-solution.html' },
    ],
    goesWith: [
      { to: 'memory', say: 'Some memory chips are made for data centers.', fact: 'Micron runs a business unit focused on memory for data center customers.', source: 'Micron', day: '2026-10-09', url: 'https://www.sec.gov/Archives/edgar/data/723125/000072312526000023/R26.htm' },
      { to: 'grid-equipment', say: 'Some makers of electrical gear sell to data centers.', fact: 'Eaton reports Electrical Americas orders up 16 percent, driven by data center momentum.', source: 'Eaton', day: '2026-02-26', url: 'https://www.sec.gov/Archives/edgar/data/1551182/000155118226000002/etn12312025exhibit99.htm' },
      { to: 'building-crews', say: 'Some data centers hire crews to wire them.', fact: 'IES Holdings designs, builds and maintains communications infrastructure inside data centers for customers.', source: 'IES Holdings', day: '2026-11-20', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826826000175/iesc-20260930.htm' },
    ],
    smaller: [
      { symbol: 'APLD', name: 'Applied Digital', does: 'Builds and runs data centers' },
      { symbol: 'IREN', name: 'IREN', does: 'Runs data centers for AI' },
    ],
    big: [
      { symbol: 'EQIX', name: 'Equinix' },
      { symbol: 'AMT', name: 'American Tower' },
      { symbol: 'DLR', name: 'Digital Realty' },
      { symbol: 'CCI', name: 'Crown Castle' },
    ],
  },
  {
    id: 'chip-factories',
    name: 'Chip factories',
    picture: 'factory',
    direction: 'Factories that make computer chips',
    offeredId: null,
    needs: [
      { to: 'chip-making-machines', say: 'Chip factories buy their tools from equipment makers.', fact: 'Samsung, SK hynix, Kioxia, and Micron are named as Lam customers making memory chips.', source: 'Lam Research', day: '2024-08-15', url: 'https://newsroom.lamresearch.com/difference-between-memory-foundry-logic-markets' },
      { to: 'materials-and-gases', say: 'Some chip factories get their gases from plants on site.', fact: 'Linde supplies Samsung\'s Pyeongtaek semiconductor complex through multiple on-site gas facilities.', source: 'Linde', day: '2025-04-29', url: 'https://www.linde.com/news-and-media/2025/linde-to-expand-supply-of-industrial-gases-to-samsung-in-south-korea' },
      { to: 'water', say: 'Making chips takes a lot of water.', fact: 'World Economic Forum author says semiconductors cannot exist without water, a lot of it.', source: 'World Economic Forum', day: '2024-07-19', url: 'https://www.weforum.org/stories/manufacturing-and-value-chains/the-water-challenge-for-semiconductor-manufacturing-and-big-tech-what-needs-to-be-done' },
      { to: 'power-plants', say: 'Some chip makers use a huge amount of electricity.', fact: 'TSMC used 24.78 billion kWh in 2023, 8.9% of Taiwan\'s power.', source: 'CommonWealth Magazine', day: '2024-08-28', url: 'https://english.cw.com.tw/article/article.action?id=3766' },
    ],
    boughtBy: [
      { to: 'chips', say: 'AI chips are built in chip factories run by other companies.', fact: 'TSMC makes the graphics processors and central processors from Nvidia, AMD and Broadcom.', source: 'CNBC', day: '2026-10-15', url: 'https://www.cnbc.com/2026/10/15/nvidia-apple-broadcom-in-fierce-battle-to-make-chips-at-tsmc.html' },
      { to: 'phones', say: 'The chips in some phones are made at big chip factories.', fact: 'Telegraph reports TSMC has made Apple\'s iPhone A-series chips for a decade.', source: 'The Telegraph', day: '2024-09-23', url: 'https://www.telegraph.co.uk/business/2024/09/23/iphone-domino-effect-risks-leaving-taiwan-beijing-mercy/' },
    ],
    goesWith: [
      { to: 'building-crews', say: 'Some chip makers hire crews to get building sites ready.', fact: 'Sterling Infrastructure was awarded site development work for a semiconductor fabrication campus.', source: 'Sterling Infrastructure', day: '2026-05-04', url: 'https://www.sec.gov/Archives/edgar/data/874238/000087423826000052/a20260504ex991earningsrele.htm' },
      { to: 'factory-robots', say: 'Chip factories use cameras that help machines line things up.', fact: 'Semiconductor manufacturers rely on Cognex machine vision to align wafers during masking and etching.', source: 'Cognex', day: '2025-02-13', url: 'https://www.sec.gov/Archives/edgar/data/851205/000085120525000012/cgnx-20241231.htm' },
    ],
    smaller: [
      { symbol: 'TSEM', name: 'Tower', does: 'Makes chips for other companies' },
      { symbol: 'GFS', name: 'GlobalFoundries', does: 'Makes chips for other companies' },
    ],
    big: [
      { symbol: 'TSM', name: 'TSMC' },
      { symbol: 'INTC', name: 'Intel' },
    ],
  },
  {
    id: 'machine-parts',
    name: 'Machine parts',
    picture: 'parts',
    direction: 'Precision parts for chip-making machines',
    offeredId: null,
    needs: [],
    boughtBy: [
      { to: 'chip-making-machines', say: 'Some chip-making machines are built with parts from other suppliers.', fact: 'Ultra Clean Holdings makes components, parts and subsystems for semiconductor capital equipment.', source: 'Ultra Clean Holdings', day: '2026-02-23', url: 'https://www.sec.gov/Archives/edgar/data/1275014/000162828026010744/uctt-20251226.htm' },
      { to: 'testing-and-packaging', say: 'Some machine parts go into tools that test and package chips.', fact: 'Advanced Energy\'s semiconductor products are used in back-end test and packaging applications.', source: 'Advanced Energy', day: '2024-02-20', url: 'https://www.sec.gov/Archives/edgar/data/927003/000092700324000003/aeis-20231231x10k.htm' },
    ],
    goesWith: [
      { to: 'materials-and-gases', say: 'Special parts carry gases and chemicals through chip-making machines.', fact: 'Ultra Clean Holdings makes gas delivery systems and chemical delivery modules for chip tools.', source: 'Ultra Clean Holdings', day: '2026-02-23', url: 'https://www.sec.gov/Archives/edgar/data/1275014/000162828026010744/uctt-20251226.htm' },
    ],
    smaller: [
      { symbol: 'UCTT', name: 'Ultra Clean', does: 'Parts and systems for chip machines' },
      { symbol: 'AEIS', name: 'Advanced Energy', does: 'Power supplies for chip machines' },
    ],
    big: [],
  },
  {
    id: 'grid-equipment',
    name: 'Grid equipment',
    picture: 'electric-grid-equipment',
    direction: 'Equipment for the electric grid',
    offeredId: 'electric-grid-equipment',
    needs: [],
    boughtBy: [
      { to: 'power-plants', say: 'Power plants need grid hardware to send their electricity out.', fact: 'Transformers step up voltage from power plants to transmission lines.', source: 'NRG Energy', day: '2025-08-13', url: 'https://www.nrg.com/en/insights/energy-education/navigating-the-impact-of-load-growth' },
      { to: 'power-lines', say: 'Power companies buy transformers and turbines from equipment makers.', fact: 'Duke Energy purchases transformers from GE Vernova in Goldsboro and turbines from Siemens Energy.', source: 'Supply Chain Digital', day: '2026-07-09', url: 'https://supplychaindigital.com/news/inside-duke-energys-dedication-to-american-suppliers' },
      { to: 'data-centers', say: 'Some makers of electrical gear sell to data centers.', fact: 'Eaton reports Electrical Americas orders up 16 percent, driven by data center momentum.', source: 'Eaton', day: '2026-02-26', url: 'https://www.sec.gov/Archives/edgar/data/1551182/000155118226000002/etn12312025exhibit99.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'POWL', name: 'Powell', does: 'Big electrical switches and controls' },
      { symbol: 'VMI', name: 'Valmont', does: 'Steel poles for power lines' },
      { symbol: 'NVT', name: 'nVent', does: 'Boxes and connectors for wiring' },
    ],
    big: [
      { symbol: 'GEV', name: 'GE Vernova' },
      { symbol: 'ETN', name: 'Eaton' },
      { symbol: 'HUBB', name: 'Hubbell' },
    ],
  },
  {
    id: 'power-lines',
    name: 'Power lines',
    picture: 'electric-utilities',
    direction: 'Electric power companies',
    offeredId: 'electric-utilities',
    needs: [
      { to: 'grid-equipment', say: 'Power companies buy transformers and turbines from equipment makers.', fact: 'Duke Energy purchases transformers from GE Vernova in Goldsboro and turbines from Siemens Energy.', source: 'Supply Chain Digital', day: '2026-07-09', url: 'https://supplychaindigital.com/news/inside-duke-energys-dedication-to-american-suppliers' },
      { to: 'copper', say: 'Copper is used in the gear that carries electricity.', fact: 'Copper Development Association says copper is used in substations, transformers and transmission.', source: 'Copper Development Association', day: '2026-12-07', url: 'https://copper.org/policy/copper-demand-availability/' },
      { to: 'building-crews', say: 'Power companies hire crews to build and fix their lines.', fact: 'MYR Group builds and maintains transmission lines for electric utility customers.', source: 'MYR Group', day: '2024-02-28', url: 'https://www.sec.gov/Archives/edgar/data/700923/000070092324000008/myrg-20231231.htm' },
    ],
    boughtBy: [],
    goesWith: [
      { to: 'power-plants', say: 'Power lines carry electricity away from the power plants.', fact: 'Duke Energy says power plants send electricity through power lines to substations.', source: 'Duke Energy', day: '2025-07-16', url: 'https://safety.duke-energy.com/schools/kids/66410-electrical-safety-smart/66411-travels-of-electricity/' },
    ],
    smaller: [
      { symbol: 'MGEE', name: 'MGE Energy', does: 'Power company in Wisconsin' },
      { symbol: 'POR', name: 'Portland General', does: 'Power company in Oregon' },
      { symbol: 'IDA', name: 'Idacorp', does: 'Power company in Idaho and Oregon' },
    ],
    big: [
      { symbol: 'SO', name: 'Southern Company' },
      { symbol: 'DUK', name: 'Duke Energy' },
      { symbol: 'AEP', name: 'American Electric Power' },
    ],
  },
  {
    id: 'building-crews',
    name: 'Building crews',
    picture: 'building-crews',
    direction: 'Construction of power lines and data centers',
    offeredId: null,
    needs: [
      { to: 'copper', say: 'Some building crews use copper in their work.', fact: 'IES Holdings lists copper among the raw materials its segments use.', source: 'IES Holdings', day: '2026-11-20', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826826000175/iesc-20260930.htm' },
    ],
    boughtBy: [
      { to: 'data-centers', say: 'Some data centers hire crews to wire them.', fact: 'IES Holdings designs, builds and maintains communications infrastructure inside data centers for customers.', source: 'IES Holdings', day: '2026-11-20', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826826000175/iesc-20260930.htm' },
      { to: 'power-lines', say: 'Power companies hire crews to build and fix their lines.', fact: 'MYR Group builds and maintains transmission lines for electric utility customers.', source: 'MYR Group', day: '2024-02-28', url: 'https://www.sec.gov/Archives/edgar/data/700923/000070092324000008/myrg-20231231.htm' },
      { to: 'homes', say: 'Some crews put the wiring into homes.', fact: 'IES Holdings\' Residential segment installs electrical systems in single-family and multi-family housing.', source: 'IES Holdings', day: '2025-11-21', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826825000174/iesc-20250930.htm' },
      { to: 'chip-factories', say: 'Some chip makers hire crews to get building sites ready.', fact: 'Sterling Infrastructure was awarded site development work for a semiconductor fabrication campus.', source: 'Sterling Infrastructure', day: '2026-05-04', url: 'https://www.sec.gov/Archives/edgar/data/874238/000087423826000052/a20260504ex991earningsrele.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'PRIM', name: 'Primoris', does: 'Builds power lines and pipelines' },
      { symbol: 'MYRG', name: 'MYR Group', does: 'Builds power lines and substations' },
      { symbol: 'IESC', name: 'IES Holdings', does: 'Wires homes and data centers' },
    ],
    big: [
      { symbol: 'PWR', name: 'Quanta' },
      { symbol: 'EME', name: 'EMCOR' },
      { symbol: 'MTZ', name: 'MasTec' },
      { symbol: 'STRL', name: 'Sterling' },
    ],
  },
  {
    id: 'heavy-machines',
    name: 'Heavy machines',
    picture: 'heavy-machines',
    direction: 'Construction and mining machines',
    offeredId: null,
    needs: [],
    boughtBy: [
      { to: 'copper', say: 'Copper miners buy and rebuild big machines made by heavy equipment makers.', fact: 'Caterpillar says Freeport McMoRan has benefited from more than 400 certified rebuilds.', source: 'Caterpillar', day: '2025-03-26', url: 'https://www.cat.com/en_US/blog/mining/articles/truck-rebuild-program-freeport.html' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'TEX', name: 'Terex', does: 'Rock crushers and lifts' },
      { symbol: 'OSK', name: 'Oshkosh', does: 'Lifts, work trucks and fire trucks' },
    ],
    big: [
      { symbol: 'CAT', name: 'Caterpillar' },
      { symbol: 'DE', name: 'Deere' },
    ],
  },
  {
    id: 'copper',
    name: 'Copper',
    picture: 'copper',
    direction: 'Copper mining',
    offeredId: null,
    needs: [
      { to: 'heavy-machines', say: 'Copper miners buy and rebuild big machines made by heavy equipment makers.', fact: 'Caterpillar says Freeport McMoRan has benefited from more than 400 certified rebuilds.', source: 'Caterpillar', day: '2025-03-26', url: 'https://www.cat.com/en_US/blog/mining/articles/truck-rebuild-program-freeport.html' },
      { to: 'water', say: 'Some copper mines run on fuel, electricity and water.', fact: 'Southern Copper lists water among its operations\' principal raw materials.', source: 'Southern Copper', day: '2025-03-03', url: 'https://www.sec.gov/Archives/edgar/data/1001838/000155837025002017/scco-20241231x10k.htm' },
    ],
    boughtBy: [
      { to: 'power-lines', say: 'Copper is used in the gear that carries electricity.', fact: 'Copper Development Association says copper is used in substations, transformers and transmission.', source: 'Copper Development Association', day: '2026-12-07', url: 'https://copper.org/policy/copper-demand-availability/' },
      { to: 'building-crews', say: 'Some building crews use copper in their work.', fact: 'IES Holdings lists copper among the raw materials its segments use.', source: 'IES Holdings', day: '2026-11-20', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826826000175/iesc-20260930.htm' },
      { to: 'fast-links', say: 'Some of the cables that join computers are made of copper.', fact: 'Credo\'s interconnect products for data infrastructure include copper as well as optical ones.', source: 'Credo', day: '2026-06-15', url: 'https://www.sec.gov/Archives/edgar/data/1807794/000162828026043303/crdo-20260502.htm' },
      { to: 'testing-and-packaging', say: 'Chip packaging companies buy copper as a raw material.', fact: 'Amkor is a large buyer of gold and other commodity materials, including copper.', source: 'Amkor Technology', day: '2025-07-29', url: 'https://www.sec.gov/Archives/edgar/data/1047127/000104712725000168/amkr-20250630.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'ERO', name: 'Ero Copper', does: 'Mines copper in Brazil' },
      { symbol: 'TGB', name: 'Taseko', does: 'Mines copper in Canada' },
      { symbol: 'HBM', name: 'Hudbay', does: 'Mines copper and gold' },
    ],
    big: [
      { symbol: 'SCCO', name: 'Southern Copper' },
      { symbol: 'FCX', name: 'Freeport' },
      { symbol: 'TECK', name: 'Teck' },
    ],
  },
  {
    id: 'nuclear-fuel',
    name: 'Nuclear fuel',
    picture: 'nuclear-power',
    direction: 'Fuel for nuclear plants',
    offeredId: null,
    needs: [
      { to: 'materials-and-gases', say: 'Some uranium miners pump oxygen into the ground.', fact: 'Uranium Energy Corp injects oxygen into Wellfield 11 to start uranium recovery.', source: 'Uranium Energy Corporation', day: '2026-06-09', url: 'https://www.uraniumenergy.com/news/releases/index.php?content_id=1138' },
    ],
    boughtBy: [
      { to: 'power-plants', say: 'Nuclear plants run on fuel that power companies buy.', fact: 'Utilities around the world use Cameco\'s products to generate nuclear electricity.', source: 'Cameco', day: '2026-11-05', url: 'https://www.sec.gov/Archives/edgar/data/1009001/000119312526449410/d185590df10.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'LEU', name: 'Centrus', does: 'Enriched uranium for power plants' },
      { symbol: 'UEC', name: 'Uranium Energy', does: 'Mines uranium in the United States' },
    ],
    big: [
      { symbol: 'CCJ', name: 'Cameco' },
    ],
  },
  {
    id: 'natural-gas',
    name: 'Natural gas',
    picture: 'oil-and-gas-production',
    direction: 'Oil and natural gas production',
    offeredId: 'oil-and-gas-production',
    needs: [
      { to: 'pipelines', say: 'Some gas drillers use pipelines to move their gas.', fact: 'Range Resources holds firm transportation contracts on multiple pipelines to move its natural gas.', source: 'Range Resources', day: '2026-02-24', url: 'https://www.sec.gov/Archives/edgar/data/315852/000119312526067292/rrc-20251231.htm' },
    ],
    boughtBy: [
      { to: 'power-plants', say: 'Some power plants burn natural gas to make electricity.', fact: 'Vistra\'s power fleet includes 23 CCGT facilities fueled by natural gas.', source: 'Vistra', day: '2025-02-28', url: 'https://investor.vistracorp.com/sec-filings/all-sec-filings/content/0001692819-25-000013/vistra-20241231.htm' },
      { to: 'materials-and-gases', say: 'Some industrial gases are made from natural gas.', fact: 'Linde\'s 10-K says most of its conventional hydrogen comes from natural gas.', source: 'Linde', day: '2025-02-26', url: 'https://www.sec.gov/Archives/edgar/data/1707925/000162828025007990/lin-20241231.htm' },
      { to: 'homes', say: 'Some homes are heated with natural gas.', fact: 'EIA reports natural gas was the main heating fuel in 47% of U.S. homes.', source: 'EIA', day: '2025-10-10', url: 'https://www.eia.gov/Todayinenergy/detail.php?id=66324' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'AR', name: 'Antero', does: 'Natural gas and oil producer' },
      { symbol: 'RRC', name: 'Range Resources', does: 'Natural gas and oil producer' },
    ],
    big: [
      { symbol: 'EQT', name: 'EQT' },
      { symbol: 'EXE', name: 'Expand Energy' },
    ],
  },
  {
    id: 'pipelines',
    name: 'Pipelines',
    picture: 'oil-and-gas-pipelines',
    direction: 'Pipelines for oil and natural gas',
    offeredId: 'oil-and-gas-pipelines',
    needs: [],
    boughtBy: [
      { to: 'natural-gas', say: 'Some gas drillers use pipelines to move their gas.', fact: 'Range Resources holds firm transportation contracts on multiple pipelines to move its natural gas.', source: 'Range Resources', day: '2026-02-24', url: 'https://www.sec.gov/Archives/edgar/data/315852/000119312526067292/rrc-20251231.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'KNTK', name: 'Kinetik', does: 'Gas pipelines and plants in Texas' },
      { symbol: 'DTM', name: 'DT Midstream', does: 'Natural gas pipelines and storage' },
    ],
    big: [
      { symbol: 'WMB', name: 'Williams' },
      { symbol: 'KMI', name: 'Kinder Morgan' },
    ],
  },
  {
    id: 'water',
    name: 'Water',
    picture: 'water-and-waste',
    direction: 'Water supply and water treatment',
    offeredId: null,
    needs: [],
    boughtBy: [
      { to: 'chip-factories', say: 'Making chips takes a lot of water.', fact: 'World Economic Forum author says semiconductors cannot exist without water, a lot of it.', source: 'World Economic Forum', day: '2024-07-19', url: 'https://www.weforum.org/stories/manufacturing-and-value-chains/the-water-challenge-for-semiconductor-manufacturing-and-big-tech-what-needs-to-be-done' },
      { to: 'copper', say: 'Some copper mines run on fuel, electricity and water.', fact: 'Southern Copper lists water among its operations\' principal raw materials.', source: 'Southern Copper', day: '2025-03-03', url: 'https://www.sec.gov/Archives/edgar/data/1001838/000155837025002017/scco-20241231x10k.htm' },
      { to: 'cooling', say: 'Some cooling systems use water to carry the heat away.', fact: 'Microsoft says datacenters primarily use water for cooling and humidification.', source: 'Microsoft', day: '2024-07-25', url: 'https://www.microsoft.com/en-us/microsoft-cloud/blog/2024/07/25/sustainable-by-design-transforming-datacenter-water-efficiency/' },
      { to: 'hospitals', say: 'Some hospitals buy help to treat their water.', fact: 'Ecolab\'s Water segment serves hospitals with water treatment products and programs.', source: 'Ecolab', day: '2024-12-31', url: 'https://www.sec.gov/Archives/edgar/data/31462/000155837025001263/ecl-20241231x10k.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'MWA', name: 'Mueller Water', does: 'Valves and fire hydrants for water' },
      { symbol: 'AWR', name: 'American States Water', does: 'Water company in California' },
      { symbol: 'BMI', name: 'Badger Meter', does: 'Water meters' },
    ],
    big: [
      { symbol: 'ECL', name: 'Ecolab' },
      { symbol: 'XYL', name: 'Xylem' },
    ],
  },
  {
    id: 'factory-robots',
    name: 'Factory robots',
    picture: 'factory-automation',
    direction: 'Factory equipment and automation',
    offeredId: 'factory-automation',
    needs: [],
    boughtBy: [
      { to: 'chip-factories', say: 'Chip factories use cameras that help machines line things up.', fact: 'Semiconductor manufacturers rely on Cognex machine vision to align wafers during masking and etching.', source: 'Cognex', day: '2025-02-13', url: 'https://www.sec.gov/Archives/edgar/data/851205/000085120525000012/cgnx-20241231.htm' },
    ],
    goesWith: [],
    smaller: [
      { symbol: 'ATS', name: 'ATS', does: 'Builds automated factory lines' },
      { symbol: 'CGNX', name: 'Cognex', does: 'Cameras that guide machines' },
      { symbol: 'SYM', name: 'Symbotic', does: 'Automation systems for warehouses' },
    ],
    big: [
      { symbol: 'ROK', name: 'Rockwell' },
      { symbol: 'TER', name: 'Teradyne' },
    ],
  },
  {
    id: 'business-software',
    name: 'Business software',
    picture: 'business-software',
    direction: 'Software that companies run their work on',
    offeredId: 'business-software',
    needs: [],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'FRSH', name: 'Freshworks', does: 'Customer service software' },
      { symbol: 'WK', name: 'Workiva', does: 'Software for company reports' },
      { symbol: 'BOX', name: 'Box', does: 'Keeps company files in the cloud' },
    ],
    big: [
      { symbol: 'MSFT', name: 'Microsoft' },
      { symbol: 'CRM', name: 'Salesforce' },
      { symbol: 'NOW', name: 'ServiceNow' },
    ],
  },
  {
    id: 'homes',
    name: 'Homes',
    picture: 'home-building-and-improvement',
    direction: 'Home building and home improvement',
    offeredId: 'home-building-and-improvement',
    needs: [
      { to: 'building-crews', say: 'Some crews put the wiring into homes.', fact: 'IES Holdings\' Residential segment installs electrical systems in single-family and multi-family housing.', source: 'IES Holdings', day: '2025-11-21', url: 'https://www.sec.gov/Archives/edgar/data/1048268/000104826825000174/iesc-20250930.htm' },
    ],
    boughtBy: [],
    goesWith: [
      { to: 'natural-gas', say: 'Some homes are heated with natural gas.', fact: 'EIA reports natural gas was the main heating fuel in 47% of U.S. homes.', source: 'EIA', day: '2025-10-10', url: 'https://www.eia.gov/Todayinenergy/detail.php?id=66324' },
    ],
    smaller: [
      { symbol: 'TGLS', name: 'Tecnoglass', does: 'Windows and glass for buildings' },
      { symbol: 'IBP', name: 'Installed Building', does: 'Puts insulation into new homes' },
    ],
    big: [
      { symbol: 'HD', name: 'Home Depot' },
      { symbol: 'DHI', name: 'D.R. Horton' },
      { symbol: 'LEN', name: 'Lennar' },
    ],
  },
  {
    id: 'hospitals',
    name: 'Hospitals',
    picture: 'hospitals',
    direction: 'Hospitals and outpatient care',
    offeredId: null,
    needs: [
      { to: 'materials-and-gases', say: 'Hospitals get the gases they need for patient care from gas makers.', fact: 'Air Liquide supplies medical gases and related services to 20,000 hospitals and clinics.', source: 'Air Liquide', day: '2024-03-27', url: 'https://www.airliquide.com/stories/healthcare/true-partner-always-there' },
      { to: 'water', say: 'Some hospitals buy help to treat their water.', fact: 'Ecolab\'s Water segment serves hospitals with water treatment products and programs.', source: 'Ecolab', day: '2024-12-31', url: 'https://www.sec.gov/Archives/edgar/data/31462/000155837025001263/ecl-20241231x10k.htm' },
    ],
    boughtBy: [],
    goesWith: [],
    smaller: [
      { symbol: 'ARDT', name: 'Ardent Health', does: 'Hospitals and clinics' },
      { symbol: 'SGRY', name: 'Surgery Partners', does: 'Surgery centers and hospitals' },
    ],
    big: [
      { symbol: 'HCA', name: 'HCA' },
      { symbol: 'THC', name: 'Tenet' },
      { symbol: 'UHS', name: 'Universal Health' },
    ],
  },
  {
    id: 'home-internet',
    name: 'Home internet',
    picture: 'mobile-and-home-internet',
    direction: 'Mobile phone and home internet service',
    offeredId: 'mobile-and-home-internet',
    needs: [],
    boughtBy: [],
    goesWith: [
      { to: 'phones', say: 'Some phone companies sell phones too.', fact: 'Verizon sells wireless devices and accessories under its brand and other brands.', source: 'Verizon', day: '2025-12-31', url: 'https://www.sec.gov/Archives/edgar/data/732712/000073271226000007/R31.htm' },
    ],
    smaller: [
      { symbol: 'LILA', name: 'Liberty Latin America', does: 'Phone and internet in Latin America' },
      { symbol: 'TDS', name: 'TDS', does: 'Phone and internet service' },
    ],
    big: [
      { symbol: 'VZ', name: 'Verizon' },
      { symbol: 'TMUS', name: 'T-Mobile' },
      { symbol: 'T', name: 'AT&T' },
      { symbol: 'CMCSA', name: 'Comcast' },
    ],
  },
];
