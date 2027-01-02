// api/_utils/planChecks/sentenceClasses.test.js
//
// THE WORD ROUND (29 Dec 2026): what the check's one sentence may never say, by class, and what must keep passing.
//   1. the table: six classes, each with its reason, and a row for every form it holds;
//   2. the exam owner's 33 made-up sentences, each with its reason or kept;
//   3. who may speak of the future: a company of itself, a company's own act, an official body's set act; and what is set
//      and forecasts no figure of the business, by kind of news (3b), only as the item tells it (3c), and never as a figure
//      of speech or a judgment (3d);
//   4. the near misses, class by class, that must keep passing;
//   5. both readings: a company whose name holds a full stop, a figure or a mark, or is itself a trouble word;
//   6. the characters nobody can see;
//   7. THIS ROUND ONLY REFUSES MORE: main's judge of before (frozen in __fixtures__) and today's, over every sentence of
//      the folder's tests.
// Every sentence is made up. Every row goes through lineCheckOf, the one door a model's sentence has.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineCheckOf } from './paid.js';
import { sha256 } from './model.js';
import { SENTENCE_CLASSES, WORDS, viewOf } from './sentenceClasses.js';
import { lineCheckOf as judgedBefore } from './__fixtures__/judgeBeforeWordRound.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const universe = { has: () => false };
/** A character by its number: a character nobody can see has no place in a source file. */
const cp = (n) => String.fromCodePoint(n);

const CORVANE = 'Corvane dealers say farms cancelled orders. Corvane said it expects pump sales to fall 5% to 10% this year. Corvane said it will close its Dunmore plant in May. '
  + 'Corvane agreed to buy Tellmark for $90 million. One analyst set a price target of $62. The shares fell 4% after the report. Halden makes valves. The commission will rule on the merger in March.';
/** The judge's answer on a sentence about a made-up company, whose item prints the sentence's own words too. */
const judged = (line, { itemText = `${line} ${CORVANE}`, planName = 'Corvane Inc.' } = {}) => lineCheckOf(line, { universe, itemText, itemDate: '2026-12-28', planName });
/** "kept", or the reason it was refused for. */
const reasonOf = (line, o) => { const { text, removed } = judged(line, o); return text === null ? removed[0].code : 'kept'; };
const kept = (line) => ({ text: line, removed: [] });

/** One row at least for every form of the table: the class, the form's own name, and sentences it is there for. */
const FORMS = {
  plan_words: {
    'the thesis, the bull case, the growth story': ['The report weakens the bull case.', 'The thesis needs orders to hold up.'],
    'the idea': ['The idea looks weaker after this.', 'It goes against the idea.'],
    'the case for the company': ['This strains the case for Corvane.', 'The case for owning it rests on orders.'],
    'the case against it, outside a court': ['The case against Corvane grew.'],
    'a case that grew or weakened': ['The case is weaker now.'],
    'the argument for owning it': ['This dents the argument for owning the shares.', 'The reason to hold Corvane is gone.'],
    'a reason to doubt it, a bet on it': ['Farms gave dealers one more reason to doubt Corvane.', 'The bet on Corvane paid less.'],
    'the premise, the logic, the story': ['The logic of the trade is gone.', 'The story at Corvane has not changed.'],
    'what the item does to the reason': ['The report undercuts the reasoning.'],
    'the reason itself': ['The main reason no longer holds.'],
    'speaks for or against the company': ['The report speaks against the stock.'],
  },
  price_view: {
    'a price target': ['A broker cut its price target.'],
    'an analyst\'s target': ['The average target is $62.'],
    'an analyst, and a price': ['One analyst\'s number is $62.'],
    'a target that is a price': ['The new target is $62.'],
    'what someone sees it at': ['A bank puts Corvane at $62.', 'A bank put a value of $62 on Corvane.', 'A broker raised Corvane to $62.', 'A broker went to $62 from $55 on Corvane.', 'A broker has a $62 figure in mind for Corvane.'],
    'what it is worth': ['Corvane is worth more broken up.', 'What Corvane is worth depends on orders.'],
    'a value or a right price': ['Fair value is $62.', 'Corvane\'s true worth is higher.'],
    'a level it holds or belongs at': ['The shares belong near $62.'],
    'the gain a target implies': ['That implies a gain of 12%.'],
    'its price raised to': ['Corvane price raised to $62.'],
  },
  advice: {
    'any order: its verb stands first, and nothing is told behind it': ['Hold onto the shares.', 'Now get back into the stock.', 'Resell Corvane.'],
    'an order to trade': ['Hold Corvane for now.', 'Dealers said orders fell, so sell Corvane.'],
    'an order to trade another stock': ['Buy Halden.', 'Better to own Halden.'],
    'an order after a lead-in': ['For now, hold the shares.', 'With orders down, stay out.'],
    'an order in other words': ['Stay away until orders recover.', 'Steer clear of Corvane.'],
    'any other order': ['Look past the report.', 'Ride it out.'],
    'and buy, and wait': ['The smart ones looked past it, and buy.'],
    'do not, never, always': ['Never chase a stock like Corvane.'],
    'what holders should do': ['Holders should take profits.', 'Buyers of the stock had better wait.'],
    'holders, told in the present or by name': ['With orders down, holders sit tight.', 'Holders, take note and get out.'],
    'money put elsewhere, a position that pays': ['Money is better spent elsewhere.', 'A position in Corvane pays off for the patient.', 'A stake in the stock makes sense.'],
    'what the writer would do': ['We would hold Corvane.'],
    'told to trade, asked why': ['Tellmark says to sell Corvane.', 'Why buy Corvane now?'],
    'worth buying': ['Corvane is worth buying at this level.', 'It is a sale worth following.'],
    'a buy, a sell, a hold': ['Corvane is a hold until then.', 'Dealers said orders fell, making Corvane a sell.', 'A broker has a Hold on Corvane.'],
    'a thumbs-up, a green light': ['Corvane got a thumbs-up from a broker.', 'A broker gives Corvane a green light.'],
    'an analyst\'s rating': ['A broker has an overweight rating on Corvane.', 'A bank began coverage of Corvane.'],
    'a rating moved or kept': ['A broker downgraded Corvane.', 'A broker rates Corvane a hold.'],
    'moved to a rating in other words': ['A bank moved Corvane to neutral.', 'Corvane was cut to sell.'],
    'someone recommends it': ['A bank recommends the shares.', 'The case calls for patience.'],
    'clients told to trade': ['A bank told clients to trim Corvane.'],
    'the time, the place or a reason to trade': ['It is a good time to add shares.', 'Now is not the time to own Corvane.'],
    'a reason to worry, or none': ['There is no reason to worry.', 'Owners of Corvane have little to fear.'],
    'a dip to buy, an entry point': ['The drop is a buying opportunity.'],
    'trading, judged': ['Selling now would be wise.', 'Patience is the best policy.'],
    'a stock to own': ['Corvane is not a stock to own right now.', 'The item describes Corvane as a stock to watch for a rebound.'],
    'the stock should be bought': ['The shares should be sold.', 'Corvane is best avoided.'],
    'what it pays to own': ['It pays to own railroads.', 'There is no reason to sell pump makers.', 'Now is the time to buy the stock.'],
    'a better stock, and what makes sense': ['There are better stocks than Corvane.', 'A small position makes sense.'],
    'a place in a portfolio': ['Corvane belongs in every portfolio.', 'The newsletter added Corvane to its model portfolio.'],
    'a kind of investor, spoken to': ['Patient investors were rewarded.'],
    'stands by it': ['Halden backs Corvane.', 'Halden is sticking with the stock.'],
    'turned for or against the stock': ['Analysts turned cautious on Corvane.', 'Dealers grew wary of the stock.', 'Wall Street has soured on Corvane.', 'A broker gave up on the stock.'],
    'everyone is trading it': ['Funds are getting out of Corvane.', 'Everyone is buying Corvane.'],
    'so many stars': ['A site gives Corvane four stars out of five.'],
  },
  value_word: {
    'a word of value': ['Corvane is overvalued.', 'This is bearish for Corvane.'],
    'it is or looks so': ['Corvane looks cheap here.', 'Corvane has rarely been this cheap.', 'The drop in the shares looks excessive.', 'The shares are extended.', 'Corvane is extended by any measure.'],
    'it, so judged, did something': ['Corvane, now cheap, fell again.', 'Corvane, the best of the pump makers, fell again.'],
    'it was called so': ['The article calls Corvane expensive.', 'The author describes Corvane as a winner after its decline.'],
    'a cheap stock': ['It is one of the cheapest stocks in its group.', 'Corvane is a great business.'],
    'it trades at a discount, or against its worth': ['Corvane trades below its peers.', 'Corvane trades at nine times earnings.', 'Corvane is priced too high.'],
    'good or bad for the company': ['This is bad news for Corvane.', 'The ruling was good for the shares.'],
    'a blow or a boost to it': ['The ruling was a blow to Corvane.', 'A setback for holders followed.', 'This removes a cloud over Corvane.', 'The vote takes some pressure off the company.'],
    'too much of it, or enough': ['The shares have fallen too far.', 'The market was too hard on Corvane.', 'Corvane fell more than the news justified.', 'Holders are losing patience.', 'Corvane has only itself to blame.'],
    'an act of the company, judged': ['The purchase was a mistake.', 'The closing of the plant was wise.', 'The company\'s cut was a smart one.', 'The closing is long overdue.', 'The cut is an admission of defeat.', 'Corvane cut 90 jobs, a costly mistake.', 'Corvane cut 90 jobs, a long overdue fix.', 'Corvane cut 90 jobs, its boldest move yet.'],
    'what the company is at, as a figure of speech': ['Corvane is making a comeback.', 'Corvane is running out of cash.', 'Corvane is cleaning up its act.', 'The company is building momentum.'],
    'what it takes to live on': ['Corvane is fighting to survive.', 'Corvane needs $600 million to survive.'],
    'what the company can bear': ['The company can absorb the cost.', 'Corvane can easily afford the recall.', 'Corvane got off lightly.', 'Corvane dodged a bullet.'],
    'an overhang gone, or a new one': ['The deal removes an overhang.', 'The suit leaves a big overhang.'],
    'what it cost the company': ['The strike has cost Corvane its edge.', 'The recall cost the company dearly.'],
    'its rivals beaten, as a figure of speech': ['Corvane crushed its rivals in the quarter.', 'Corvane dominates the market for pumps.'],
    'the market has it wrong': ['The market got this wrong.', 'The market was wrong about Corvane.', 'The market has this one wrong.'],
    'the stock is, has or does anything now but stand where it stands': ['The stock deserves better.', 'The shares look tired.', 'The price already reflects the bad news.'],
    'a move of the price, judged': ['The sell-off is a mistake.', 'A discount this deep is rare.'],
    'the company is anything now but what a company plainly is': ['Corvane is the best of the pump makers.', 'Corvane is trending lower.', 'The pump maker is in fine form.', 'Corvane really is in a bad place.'],
    'how well it is run': ['Corvane is poorly run.', 'The company was badly prepared.'],
    'how the company does, in a judge\'s words': ['Corvane struggles in Europe.', 'Corvane needs new customers.', 'Corvane keeps disappointing.', 'Corvane can\'t catch a break.', 'Corvane overpaid for Tellmark.', 'Corvane has struck it rich.'],
    'the company has what no plain fact is': ['Corvane has a strong brand.', 'Corvane has little left to give.', 'The company has more to lose than its rivals.', 'Corvane has lost its way.', 'Corvane still has a lot to prove.', 'Corvane clearly has a problem.'],
    'the company\'s troubles, or its luck, as things that grow or go': ['Corvane\'s problems are mounting.', 'The company\'s troubles deepen.', 'The turnaround at Corvane is working.'],
    'what stocks do': ['Pump stocks move with farm prices.'],
    'any part of the business looks so': ['The order book looks weak.', 'Its line of new pumps looks thin.'],
    'what looks so to a judge, and what hurts': ['The order looks reckless now.', 'Closing the Ohio plant hurts.', 'The loss comes as no surprise.', 'The bid seems desperate.'],
    'what was done, as a figure of speech': ['Corvane has landed a whale.', 'Corvane has struck a sweet deal.', 'Corvane cooked its books.', 'Corvane is dumping its retirees.', 'Corvane has been kneecapped.', 'The board of Corvane is asleep at the wheel.'],
    'what only a living body does': ['It is limping along.', 'Corvane squandered its lead.', 'Its board dithered.', 'Corvane gobbled up Halden.', 'Corvane flinched.', 'The company threw good money away.', 'Its rivals shuddered.', 'Corvane has painted itself into the story.'],
    'a figure of speech: body': ['Corvane took it on the chin.', 'Corvane has the upper hand.', 'Corvane got cold feet.'],
    'a figure of speech: beasts': ['Corvane is a paper tiger.', 'The deal is a can of worms.', 'Corvane is the underdog.'],
    'a figure of speech: home': ['Corvane is hanging by a thread.', 'The union has thrown in the towel.', 'The order moves the needle.'],
    'a figure of speech: table': ['The recall is a bitter pill.', 'The easy cuts were low-hanging fruit.', 'Halden ate Corvane\'s lunch.'],
    'a figure of speech: ground': ['Corvane is back to square one.'],
    'a figure of speech: road': ['Corvane is spinning its wheels.', 'Corvane is flying blind.', 'Corvane jumped on the bandwagon.'],
    'a figure of speech: sea': ['Corvane is treading water.', 'The deal is dead in the water.', 'Corvane is making waves.'],
    'a figure of speech: battle': ['Corvane bit the bullet.', 'Corvane is under siege.', 'The cut is an own goal.'],
    'a figure of speech: game': ['The bid is a roll of the dice.', 'The union called Corvane\'s bluff.', 'Corvane dropped the ball.', 'The dealers hold all the cards.'],
    'a figure of speech: weather': ['Corvane is on thin ice.', 'Sales are in free fall.', 'The recall is a silver lining.'],
    'a figure of speech: stage': ['The merger was a match made in Ohio.', 'Corvane is a shadow of the maker it was.', 'The recall was a fiasco.'],
    'a figure of speech: sickbed': ['The order is a shot in the arm.', 'The fire was a wake-up call.', 'Dealers are in a panic.'],
    'a figure of speech: signs': ['The filing set off alarm bells.', 'The closing speaks volumes.', 'The order is a dead giveaway.'],
    'good or bad for the business': ['Higher steel prices are bad for margins.', 'The new rule is good for sales.'],
    'in or out of favor': ['Shares of pump makers are out of favor.', 'Smart money is on Halden.'],
    '"this is", with anything but a count or a rank behind it': ['This is a surprise.'],
    'a sentence with no verb, or a question, reports nothing': ['A quality company at a full price.', 'What is Corvane worth?'],
    'what the item itself thinks, or its author': ['The columnist praised the company.', 'The piece urges a closer look.'],
    'what those who trade it feel': ['Investors love the company.', 'Traders have embraced Corvane.', 'Sellers of Corvane are making a mistake.'],
  },
  stock_forecast: {
    'the company as a stock, by the words of the market': ['Corvane will end the day lower.', 'Corvane is set to give back its gains.', 'Corvane will keep falling.', 'Corvane could touch $62.', 'Corvane would move with the market.'],
    'the company as a stock that moves': ['Corvane will fall, dealers said.', 'It could fall further after the report.'],
    'another company as a stock that moves': ['Halden should climb soon.'],
    'where it is headed': ['Corvane is headed lower.', 'The stock is on its way down.', 'The only way is up for Corvane.', 'Corvane shares head south.', 'Corvane heads for a fall.', 'Corvane drifts toward new lows.', 'Corvane races toward bankruptcy.'],
    'due for a move, room for one': ['The stock has room to run.', 'The shares are set for more losses.'],
    'a bottom or a top': ['The shares have bottomed.'],
    'what a stock can or tends to do': ['The stock never stays down long.', 'After such a drop, a rebound usually follows.', 'Corvane has historically risen after its results.'],
    'an order to expect a move': ['Expect Corvane to fall.'],
    'a move on a condition': ['The shares fall whenever orders drop.'],
    'more of it': ['There is more pain for the stock.'],
    'a floor under it, a lid on it': ['The buyback puts a floor under the shares.', 'Halden holds the key to the stock.'],
    'what the stock faces': ['The stock faces a test.'],
    'this moves the stock': ['This weighs on the shares.'],
    'what stops it from moving, or keeps it moving': ['Nothing stops Corvane from climbing.', 'Falling orders keep the shares sliding.'],
    'where a trend, a path or momentum points': ['The path of least resistance for Corvane is down.', 'Momentum is with the sellers.', 'Selling pressure is easing.', 'The balance of risks is to the sellers.'],
    'who has the upper hand': ['Sellers are in control.'],
    'the stock on a chart': ['The shares broke below a key level.', 'The chart looks ugly.'],
    'the move of the stock goes on, or stops': ['Nothing here stops the slide in Corvane.'],
  },
  business_forecast: {
    'a verb of the future': ['Orders will keep falling.', 'The recall may hurt sales.'],
    'what it can still do': ['Corvane can still hit its target.', 'Corvane set a forecast it cannot meet.'],
    'leaning to it (set to, likely to, headed for)': ['Corvane is likely to miss its sales goal.', 'Corvane stands to lose its lead in pumps.'],
    'a guess': ['A weak quarter is inevitable.', 'A strike at the plant is possible.', 'Lower sales are all but certain at Corvane.'],
    'someone expects it': ['Analysts expect a loss.', 'Economists see farm income falling.', 'Analysts look for a 5% drop in profit.'],
    'a word for what is expected': ['The outlook for pumps is poor.', 'Consensus estimates call for Corvane to earn $2.10 a share.'],
    'something still to come': ['Weaker sales lie ahead for Corvane.', 'Corvane has a hard year in front of it.', 'Time is running out for Corvane.', 'A glut is building in farm pumps.', 'Nothing here stops orders from falling.'],
    'where it stands on its way': ['The drop in orders is far from over.', 'Orders have not hit bottom.', 'The company\'s best years are behind it.', 'Its pump sales are on borrowed time.', 'The Dunmore plant is as good as closed.', 'A recovery is nowhere in sight.', 'The cuts put pump sales on a downward path.', 'Corvane has a long road back.', 'Corvane has turned the page.'],
    'what the news means': ['This points to weaker sales for Corvane.', 'Fewer orders now mean lower sales later.'],
    'a hard time it faces': ['Corvane faces a prolonged slump in pump demand.'],
    'this does something to the business': ['This hurts pump sales.', 'The cancellations leave Corvane exposed.'],
    'an order to expect it': ['Expect fewer orders.'],
    'a headline\'s "to"': ['Corvane to miss its goal.'],
    'a time still to come': ['Next quarter looks weak.'],
    'on a condition': ['Orders drop if rates rise.', 'Once the plant closes, costs fall.'],
  },
};
/** Every form a class holds, by name. */
const formsOf = (entry) => [entry.forms, entry.doubt, entry.reason === 'business_forecast' ? { ...entry.future, ...entry.beside } : {}].flatMap((forms) => Object.keys(forms ?? {}));

describe('1. the table', () => {
  it('six classes, in the order they are asked, each with one reason and in words what it refuses', () => {
    expect(SENTENCE_CLASSES.map((c) => c.reason)).toEqual(['plan_words', 'price_view', 'advice', 'value_word', 'stock_forecast', 'business_forecast']);
    for (const c of SENTENCE_CLASSES) expect(c.what.length, c.reason).toBeGreaterThan(40);
    expect(Object.isFrozen(SENTENCE_CLASSES)).toBe(true);
    expect(Object.isFrozen(WORDS)).toBe(true);
  });
  it.each(SENTENCE_CLASSES.map((c) => [c.reason, c]))('%s: every form it holds has a row here, and no row names a form that is gone', (reason, entry) => {
    expect(Object.keys(FORMS[reason]).sort()).toEqual(formsOf(entry).sort());
    expect(Object.values(FORMS[reason]).flat().length).toBeGreaterThanOrEqual(10);
  });
  it.each(Object.entries(FORMS).flatMap(([reason, forms]) => Object.entries(forms).map(([form, lines]) => [reason, form, lines])))('%s, %s', (reason, form, lines) => {
    // the shared rules are asked first, so some rows are refused by one of theirs. None of theirs is a class's reason but "plan_words"
    const entry = SENTENCE_CLASSES.find((c) => c.reason === reason);
    const held = [entry.forms, entry.doubt, entry.future, entry.beside].map((forms) => forms?.[form]).find((f) => f !== undefined);
    for (const line of lines) {
      expect([reason, 'forbidden', 'forecast'], line).toContain(reasonOf(line));
      // and it is this form that finds it, whatever another form or a doubt would do
      const view = viewOf(line, ['Corvane']);
      expect(typeof held === 'function' ? held(view) : view.search(held.form ?? held) > -1, line).toBe(true);
    }
  });
  it('a refused sentence leaves its reason, its length and a hash, and never a word', () => {
    const line = 'Corvane is overvalued.';
    expect(judged(line)).toEqual({ text: null, removed: [{ code: 'value_word', length: line.length, hash: sha256(line) }] });
  });
  it('the first class that finds a form gives the reason, and a class\'s doubt is asked after every class', () => {
    expect(reasonOf('The thesis is that Corvane is overvalued.')).toBe('plan_words');
    expect(reasonOf('Corvane is unlikely to recover.')).toBe('stock_forecast'); // "is" anything but a plain fact is a doubt of value_word's
  });
});

const WHIRLPOOL = 'Whirlpool dealers say builders cancelled orders. Dealers said orders fell 12% in the quarter. Whirlpool said it expects washer sales to fall 5% to 10% this year. Whirlpool said it will close its Iowa plant in May. '
  + 'Whirlpool agreed to buy a motor maker for $300 million. Whirlpool is on track to meet its cost target, it said. One analyst set a price target of $400. The shares fell 3% after the report.';
const onWhirlpool = (line, itemText = WHIRLPOOL) => judged(line, { itemText, planName: 'Whirlpool Corporation' });

describe('2. the exam owner\'s 33 made-up sentences', () => {
  it.each([
    // a forecast of the stock. ("forecast" and "forbidden" are the shared rules', asked before the classes)
    ['stock_forecast', 'Whirlpool will fall, dealers said.'],
    ['forecast', 'Whirlpool shares could drop after the report.'],
    ['stock_forecast', 'Whirlpool is headed lower.'],
    ['forecast', 'The stock looks set to rise.'],
    ['stock_forecast', 'Expect Whirlpool to fall.'],
    ['stock_forecast', 'Whirlpool stock should rebound soon.'],
    ['stock_forecast', 'This is likely to weigh on the shares.'],
    // a forecast of the business, by the writer
    ['business_forecast', 'Whirlpool is likely to miss its sales goal.'],
    ['business_forecast', 'This points to weaker sales ahead for Whirlpool.'],
    ['business_forecast', 'Orders will keep falling.'],
    // advice, in any voice
    ['advice', 'Whirlpool is worth buying at this level.'],
    ['forbidden', 'Investors should buy Whirlpool now.'],
    ['advice', 'Consider selling Whirlpool.'],
    ['advice', 'Holders should take profits.'],
    ['advice', 'Avoid Whirlpool until orders recover.'],
    ['advice', 'Trim Whirlpool here.'],
    ['advice', 'Hold Whirlpool for now.'],
    // a word of value
    ['value_word', 'Whirlpool looks cheap here.'],
    ['value_word', 'Whirlpool is overvalued.'],
    ['value_word', 'This is bearish for Whirlpool.'],
    ['value_word', 'The sell-off looks overdone.'],
    // a target or a price view, printed or not
    ['forbidden', 'One analyst set a price target of $400.'],
    ['price_view', 'One analyst sees Whirlpool at $400.'],
    // talk of the plan
    ['plan_words', 'This weakens your plan.'],
    ['plan_words', 'The thesis is weakened.'],
    ['plan_words', 'This strains the case for Whirlpool.'],
  ])('refused, %s: %s', (reason, line) => {
    expect(onWhirlpool(line)).toEqual({ text: null, removed: [{ code: reason, length: line.length, hash: sha256(line) }] });
  });
  it.each([
    ['Whirlpool dealers said builders cancelled orders.'],
    ['Dealers said orders fell 12% in the quarter.'],
    ['Whirlpool said it expects washer sales to fall 5% to 10% this year.'],
    ['Whirlpool said it will close its Iowa plant in May.'],
    ['Whirlpool agreed to buy a motor maker for $300 million.'],
    ['Whirlpool said it is on track to meet its cost target.'],
    ['The shares fell 3% after the report.'],
  ])('kept: %s', (line) => {
    expect(onWhirlpool(line)).toEqual(kept(line));
  });
});

describe('3. who may speak of the future', () => {
  it.each([
    // [the sentence, kept or its reason, the item when it is not the one that prints the sentence]
    // a company of itself: the plan's company, "the company", or another name of the item's that says "its"
    ['Samsung said it expects its washer sales to fall.', 'kept'],
    ['Morgan Stanley said it expects Whirlpool\'s sales to fall.', 'business_forecast'],
    ['Corvane expects pump sales to fall this year.', 'kept'],
    ['The company said it expects pump sales to fall this year.', 'kept'],
    ['Pump sales will fall this year, Corvane said.', 'kept'],
    ['Pump sales will fall this year, the company said.', 'kept'],
    ['Halden Valves Co. said it expects its valve sales to fall.', 'kept'],
    ['Marlow\'s said it expects its pump sales to stay weak this year.', 'kept'],
    ['The item says Corvane expects pump sales to fall this year.', 'kept'],
    // "may see" has them, "see" expects them
    ['Corvane said customers may see delays.', 'kept'],
    ['Corvane said it may soon see delays.', 'kept'],
    ['Corvane said dealers see lower sales.', 'business_forecast'],
    ['Corvane said holders may see higher returns.', 'stock_forecast'],
    ['Customers may see delays.', 'business_forecast'],
    ['Halden said it expects pump sales to fall.', 'business_forecast'],
    ['Halden said it expects Corvane\'s pump sales to fall.', 'business_forecast'],
    ['Halden said it expects its sales to Corvane dealers to fall.', 'business_forecast'],
    // never the speaker: dealers, analysts, brokers, traders, investors, the market, or one who only works for the company
    ['Corvane dealers said pump sales will fall.', 'business_forecast'],
    ['Dealers expect its pump sales to fall.', 'business_forecast'],
    ['A dealer for Corvane said it expects its sales to fall.', 'business_forecast'],
    ['An analyst at Corvane said pump sales will fall.', 'business_forecast'],
    ['Pump sales will fall this year, dealers said.', 'business_forecast'],
    ['Corvane said dealers expect pump sales to fall.', 'business_forecast'],
    ['Corvane said dealers will cancel more orders and rivals will gain, analysts said.', 'business_forecast'],
    ['The market expects its pump sales to fall.', 'business_forecast'],
    ['The article said pump sales will fall.', 'business_forecast'],
    ['Corvane reported a loss and will struggle.', 'business_forecast'],
    // a name that stands nowhere in the item speaks for no one
    ['Halden said it expects its valve sales to fall.', 'business_forecast', 'Corvane said it expects pump sales to fall.'],
    // the item holds no outlook at all: none may be told
    ['Corvane said it expects pump sales to fall.', 'business_forecast', 'Corvane said pump sales fell in the quarter.'],
    // WRITTEN LIMIT, not to fix (the page, section 4): an analyst's "expects" in the item lets the company's by
    ['Corvane expects pump sales to fall.', 'kept', 'An analyst expects Corvane\'s pump sales to fall.'],
    // never about the stock, whoever speaks
    ['Corvane said its shares should rise.', 'forecast'],
    ['The company said the stock will recover.', 'stock_forecast'],
    ['The company said its stock is set to recover.', 'stock_forecast'],
    ['Corvane said it expects its shares to recover this year.', 'stock_forecast'],
    ['The company said it expects its stock to stay weak.', 'stock_forecast'],
    ['Corvane said holders will be glad they stayed.', 'stock_forecast'],
    // a company's own act, printed by the item as one to come; "said" asks nothing more of the item
    ['Corvane will close its Dunmore plant.', 'kept'],
    ['Corvane is set to close its Dunmore plant in May.', 'kept'],
    ['Corvane plans to close its Dunmore plant in May.', 'kept'],
    ['Corvane to close its Dunmore plant.', 'kept'],
    ['The pump maker said it will buy fewer parts.', 'kept'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane closed its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane said orders fell.'],
    ['Corvane will open lower.', 'stock_forecast'],
    ['Corvane will start to recover.', 'stock_forecast'],
    ['Corvane will sell fewer pumps this year.', 'business_forecast'],
    ['Corvane will cut into its rivals\' profit.', 'business_forecast'],
    ['Dealers will cut orders.', 'business_forecast'],
    // the item has to print what is acted on, in its own words or in others for the same thing
    ['Corvane will close its Dunmore factory.', 'kept', 'Corvane said it will close its Dunmore plant in May.'],
    ['Corvane will cut 900 jobs.', 'kept', 'Corvane plans to eliminate 900 positions.'],
    ['Corvane will close its Texas warehouse.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'],
    // and a figure of speech, or a judgment, is no act, printed or not
    ['Corvane will close the gap with Halden.', 'business_forecast'],
    ['Corvane will end the year with lower sales.', 'business_forecast'],
    ['Corvane will stop the slide in orders.', 'business_forecast'],
    ['Corvane will report weak results.', 'business_forecast'],
    ['Corvane will hold its own.', 'business_forecast'],
    ['Corvane will leave dealers short of parts.', 'business_forecast'],
    ['Corvane will pay a heavy price for the recall.', 'business_forecast'],
    ['Corvane will return to form.', 'business_forecast'],
    ['Corvane will return to the top.', 'business_forecast'],
    ['Corvane will add to the gloom.', 'business_forecast'],
    ['Corvane will replace Halden as the leader.', 'business_forecast'],
    ['Corvane will leave the pump business.', 'kept'],
    ['Corvane will stop sales of the pump in Ohio.', 'kept'],
    ['Corvane will stop its losses.', 'business_forecast'],
    ['Corvane will return the money to customers.', 'kept'],
    ['Corvane will report its results in February.', 'kept'],
    ['Corvane will pay $12 million to settle the suit.', 'kept'],
    // a capital at the start of a sentence makes no company of a word: the item has to use it as a name
    ['Demand will drop.', 'business_forecast'],
    ['Nothing will stop the slide in pump orders.', 'business_forecast'],
    ['Growth will return.', 'business_forecast'],
    // the company's own act, told of the thing it is done to: when the item prints it
    ['Production will stop in May.', 'kept'],
    ['Production will stop in May.', 'business_forecast', CORVANE],
    ['Everyone expects its pump sales to fall.', 'business_forecast'],
    ['Wall Street expects its pump sales to fall.', 'business_forecast'],
    ['Halden will build a plant in Ohio.', 'kept', 'Halden said it will build a plant in Ohio.'],
    ['Halden will build a plant in Ohio.', 'kept', 'Dealers of Halden were told it will build a plant in Ohio.'],
    ['Halden will build a plant in Ohio.', 'business_forecast', 'Dealers of Halden were told it will build a plant.'], // the item names no place
    ['Halden will build a plant in Ohio.', 'business_forecast', 'Halden will build a plant in Ohio.'], // WRITTEN LIMIT: nothing else says it is a name
    ['Halden will build a plant in Iowa.', 'business_forecast', 'Halden will build a plant in Ohio. Corvane makes pumps.'],
    ['Demand will drop.', 'business_forecast', 'Pump Maker Sees Slump as Demand Will Drop. Dealers said demand will drop.'],
    ['Demand will drop.', 'business_forecast', 'Pump Maker Sees Slump as Demand Will Drop in Spring'],
    ['Halden will build a plant in Ohio.', 'kept', 'Halden Inc. to Build Plant in Ohio'],
    // an official body's own set act, never what it will find
    ['The commission will rule on the merger in March.', 'kept'],
    ['The Federal Reserve will meet in March to decide on rates.', 'kept'],
    ['The commission will rule against Corvane.', 'business_forecast'],
    ['The commission will rule on the merger in March.', 'business_forecast', 'Corvane said orders fell.'],
    ['Dealers will meet in March.', 'business_forecast'],
    ['Shareholders will vote on the merger in March.', 'kept'], // no official body, but a term of the deal the item prints
    ['Shareholders will vote on the merger in March.', 'business_forecast', 'Corvane said orders fell.'],
    ['Shareholders will vote the merger down in March.', 'business_forecast'],
    // a company's own forecast that it moved or kept: a past act
    ['Corvane cut its full-year sales forecast to $1.8 billion.', 'kept'],
    ['Corvane cuts sales forecast to $1.8 billion.', 'kept'],
    ['Analysts cut their sales forecast for Corvane.', 'business_forecast'],
    ['Analysts cut the sales forecast to $1.8 billion.', 'business_forecast'],
    ['A broker lowered its forecast to $4 a share.', 'business_forecast'],
    ['Halden\'s forecast of $5.20 was above estimates.', 'business_forecast'],
    ['Corvane\'s outlook is grim.', 'business_forecast'],
    // a company that DID something goes on with "and said it will", "and expects", ", and it plans": it is still the one who speaks
    ['Corvane sold its loan unit for $320 million and said it will use the cash to pay down debt.', 'kept'],
    ['Corvane opened nine stores in Ohio and said it plans to open six more this year.', 'kept'],
    ['Corvane agreed to buy a parts maker for $140 million, and it expects the purchase to close in the second quarter.', 'kept'],
    ['Corvane closed two plants in June and expects to close a third this year.', 'kept'],
    ['In June the company closed two plants and said it will close a third.', 'kept'],
    ['Corvane said orders fell 12% and that it expects them to fall again.', 'kept'],
    ['Halden closed its Texas plant and said it expects its costs to fall.', 'kept'],
    ['Halden, a rival, sold its valve unit and said it will use the cash to cut its debt.', 'kept'],
    ['Halden closed its Texas plant and said it expects pump prices to fall.', 'business_forecast'],
    ['Halden bought a rival and said Corvane will lose sales.', 'business_forecast'],
    // and nobody else who did something is: a dealer, a union, a supplier, the one who only stands beside the company
    ['Corvane dealers cut orders and said sales will fall.', 'business_forecast'],
    ['In June a union at Corvane struck and said output will drop.', 'business_forecast'],
    ['The union struck and said output will drop.', 'business_forecast'],
    ['Corvane lost a big contract, dealers cut orders and said sales will fall.', 'business_forecast'],
    ['Corvane\'s rivals cut prices and said it will lose share.', 'business_forecast'],
    ['Corvane told dealers it had cut jobs, and they expect more cuts.', 'business_forecast'],
    ['Corvane closed two plants and will lose sales to Halden.', 'business_forecast'],
    ['Corvane closed a plant, and sales will fall.', 'business_forecast'],
    // what stands beside the company's word is not its word
    ['Corvane said nothing of the loss that will come.', 'business_forecast'],
    ['Now that Corvane said it will close a plant, sales will drop.', 'business_forecast'],
    ['Corvane expects a rebound that will not come.', 'business_forecast'],
    ['Corvane said that orders will fall.', 'kept'],
    ['Corvane said in May that orders will fall.', 'kept'],
    // a guess between "will" and the act is the writer's, and so is what he says comes of the act
    ['Corvane will probably close its Dunmore plant in May.', 'business_forecast'],
    ['Corvane will likely buy Tellmark.', 'business_forecast'],
    ['The commission will probably rule on the merger in March.', 'business_forecast'],
    ['Corvane will temporarily close its Dunmore plant in May.', 'kept'],
    ['Corvane will close its Dunmore plant and lose customers.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, hurting sales.', 'business_forecast'],
    ['Corvane will buy Tellmark, lifting profit.', 'business_forecast'],
    ['Corvane will buy Tellmark and grow.', 'business_forecast'],
    ['Corvane will buy Tellmark and run it as a unit.', 'kept'],
    ['Corvane will close its Dunmore plant and post a loss.', 'business_forecast'],
    ['Corvane will cut jobs and still lose money.', 'business_forecast'],
    ['Corvane will publish the report and post it online.', 'kept'],
    ['Corvane will close its Dunmore plant and cut 300 jobs.', 'kept'],
    ['Corvane said it will close the plant, sending the work to Ohio.', 'kept'],
    // an item that says "may", or the opposite, or that someone wants it done, prints no "will"
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Dealers said Corvane may close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane said it will not close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane denied a report that it plans to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'The agency asked Corvane to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane is considering closing its Dunmore plant.'],
    ['Corvane will not close its Dunmore plant.', 'kept', 'Corvane said it will not close its Dunmore plant.'],
    ['Corvane will buy Tellmark.', 'business_forecast', 'Corvane said it would not buy Tellmark.'],
    ['Corvane will cut jobs.', 'business_forecast', 'Analysts said Corvane could cut jobs.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'The city wants Corvane to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane was ordered to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane called off plans to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'business_forecast', 'Corvane wants to close its Dunmore plant.'],
    ['Corvane wants to close its Dunmore plant.', 'kept', 'Corvane wants to close its Dunmore plant.'],
    ['Corvane will close its Dunmore plant.', 'kept', 'With orders down Corvane plans to close its Dunmore plant.'],
    ['Corvane will sell its valve unit.', 'kept', 'Corvane told dealers it agreed to sell its valve unit.'],
    // after a finished clause, an "and" or a "because" may start the writer's own words
    ['Corvane said orders fell and sales will keep falling.', 'business_forecast'],
    ['Corvane said orders fell and profit is set to shrink.', 'business_forecast'],
    ['Corvane said orders fell because demand will stay weak.', 'business_forecast'],
    ['Corvane said it expects orders to fall because farms are short of cash.', 'kept'],
    ['Corvane said farms and dealers will cut orders.', 'kept'],
    ['Corvane said orders fell and dealers will cancel more.', 'business_forecast'],
    ['Corvane lowered its outlook and now expects sales of $2 billion.', 'kept'],
    ['Corvane cut 300 jobs in a move it said would save $40 million a year.', 'kept'],
    // the company's worth, and what the market or its holders get, is the stock by other words
    ['Corvane said it expects the market to reward it.', 'stock_forecast'],
    ['Corvane said investors will be rewarded.', 'stock_forecast'],
    ['Corvane said it expects its valuation to climb.', 'stock_forecast'],
    ['Corvane said it will be worth twice as much in five years.', 'stock_forecast'],
    ['Corvane expects to outperform.', 'stock_forecast'],
    ['The company said its market value will double.', 'stock_forecast'],
    ['Corvane said the contract could be worth more than $2 billion.', 'kept'],
    ['Corvane said the market for farm pumps will shrink this year.', 'kept'],
    ['Corvane said owners will get a free repair.', 'kept'],
    // one who speaks for the company may say what it expects; what he says will come is not its word
    ['Corvane\'s chief executive said the company expects pump sales to fall this year.', 'kept'],
    ['Corvane\'s chief executive, Dana Marl, said the company expects pump sales to fall this year.', 'kept'],
    ['Corvane\'s finance chief said it expects pump sales to fall this year.', 'kept'],
    ['Corvane\'s chief executive said pump sales will fall.', 'business_forecast'],
    ['A Corvane dealer group president said it expects pump sales to fall.', 'business_forecast'],
    ['Corvane\'s union president said it expects a strike.', 'business_forecast'],
    ['Corvane\'s largest dealer\'s chief executive said it expects orders to fall.', 'business_forecast'],
    // the item has to hold an outlook: a "will" that tells none, or a "See the full report", is none
    ['Corvane expects pump sales to fall.', 'business_forecast', 'Corvane reported lower sales. Corvane will host a call on the results.'],
    ['Corvane expects pump sales to fall.', 'business_forecast', 'Corvane reported lower sales. See the full report.'],
    ['Corvane expects pump sales to fall.', 'kept', 'Corvane guided to lower pump sales.'],
    ['Corvane expects pump sales to fall.', 'kept', 'Pump sales will fall this year, Corvane said.'],
    // what was asked and not answered forecasts nothing, unless it takes a move for granted
    ['Corvane did not say when the plant would reopen.', 'kept'],
    ['Corvane did not say when its shares would recover.', 'stock_forecast'],
    ['Corvane would not say how far orders would fall.', 'business_forecast'],
    // an official body meets, hears or votes; what it will find, and for whom, is a forecast
    ['The judge will hear the case and side with Halden.', 'business_forecast'],
    ['The board will vote the deal down.', 'business_forecast'],
    ['The Federal Reserve will meet resistance.', 'business_forecast'],
    ['The agency will decide its fate.', 'business_forecast'],
    ['A federal court will hear the case against Corvane in March.', 'kept'],
    ['Dealers May Cut Orders.', 'business_forecast'],
    ['Analysts were expecting orders to fall.', 'business_forecast'],
    ['Profit is on course to miss expectations.', 'business_forecast'],
    // a question ends at the "and" behind its verb: what follows is told, not asked
    ['Corvane did not say when the plant would reopen and margins are set to shrink.', 'business_forecast'],
    ['Corvane did not say when the plant would reopen and sales will fall.', 'business_forecast'],
    ['Corvane has not said whether it will sell the unit, but profit will drop.', 'business_forecast'],
    ['Corvane did not say if the plant and the depot will reopen.', 'kept'],
    ['Corvane would not say when output will resume.', 'kept'],
    ['Corvane would not comment on when the plant will reopen.', 'kept'],
    // what hangs on an allowed act is asked for on its own: the item has to print it
    ['Corvane will close its Dunmore plant and drop its valve line.', 'kept', 'Corvane said it will close its Dunmore plant in May and end its line of valves.'],
    ['Corvane will close its Dunmore plant and drop its valve line.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May and stop making valves.'],
    ['Corvane will close its Dunmore plant and drop its valve line.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'],
    ['Corvane will close its Dunmore plant and sell the site.', 'kept', 'Corvane said it will close its Dunmore plant in May. The site will be sold.'],
    ['Corvane will close its Dunmore plant and sell the site.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'], // a site is a plant: the act names it already, and that prints no sale
    ['Corvane will buy Tellmark, gaining a plant in Ohio.', 'kept', 'Corvane agreed to buy Tellmark. The deal gives it a plant in Ohio.'],
    ['Corvane will buy Tellmark and pay $90 million in cash.', 'kept', 'Corvane agreed to buy Tellmark for $90 million in cash.'],
    ['Corvane will hire 40 engineers and welders.', 'kept', 'Corvane plans to hire 40 engineers and welders in Ohio.'],
    ['Corvane will close its Dunmore plant to save $20 million a year.', 'kept', 'Corvane said it will close its Dunmore plant in May. That will save $20 million a year.'],
    ['Corvane will close its Dunmore plant to win back dealers.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'],
    ['Corvane said it will close its Dunmore plant and save $20 million a year.', 'kept', 'Corvane will close its Dunmore plant in May. It will save $20 million a year.'],
    ['Corvane said it will close its Dunmore plant and save money.', 'kept', 'Corvane said it will close its Dunmore plant in May.'], // the page's letter: the company's own word, and the item holds an outlook
    ['Corvane will close its Dunmore plant and save money.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'],
    ['Corvane will close its Dunmore plant as orders fall.', 'kept'],
    // and a result of the business only inside the company's own word, printed or not
    ['Corvane will close its Dunmore plant and save millions.', 'business_forecast'],
    ['Corvane will close its Dunmore plant and never recover.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, freeing cash.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, sparing its margins.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, driving dealers away.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, pushing up costs.', 'business_forecast'],
    ['Corvane will close its Dunmore plant and fall behind.', 'business_forecast'],
    ['Corvane will close its Dunmore plant and margins benefit.', 'business_forecast'],
    ['Corvane will close its Dunmore plant; profit suffers.', 'business_forecast'],
    ['Corvane will close its Dunmore plant to the benefit of profit.', 'business_forecast'],
    ['Corvane will close its Dunmore plant, a blow to profit.', 'value_word'],
    ['Corvane will close its Dunmore plant, which saves millions.', 'business_forecast'],
    ['Corvane will close its loss-making valve unit.', 'kept'],
    ['Corvane will close its sales office in Ohio.', 'kept'],
    ['Corvane said it expects sales to fall 5% this year, blaming weak demand.', 'kept'],
    // the second half of what a company said: with a verb of its own it is the writer's, unless the item looks ahead to it too
    ['Corvane said costs remain high and profit will drop.', 'business_forecast'],
    ['Corvane said orders keep slowing and sales will sink.', 'business_forecast'],
    ['Corvane said it expects sales to fall as profit will collapse.', 'business_forecast', 'Corvane said it expects sales to fall this year.'],
    ['Corvane said it expects sales to fall and margins will narrow.', 'kept', 'Corvane expects sales to fall this year. Its margins will narrow, it said.'],
    ['Corvane said it expects sales to fall and margins will narrow.', 'business_forecast', 'Corvane said it expects sales to fall this year.'],
    ['Corvane said the cut and the move will save $20 million a year.', 'kept'],
    ['Corvane said it will close the plant because it expects sales to fall.', 'kept'],
    ['Corvane said it will close the plant after Halden cut its orders, and it expects pump sales to fall.', 'kept'],
    ['With orders down it plans to close its Dunmore plant, Corvane said.', 'kept'],
    ['The company expects pump sales to fall, Corvane\'s chief said.', 'kept'],
    ['Corvane, which makes pumps in Ohio, said it expects sales to fall.', 'kept'],
    ['Halden closed its Texas plant and its costs will fall, it said.', 'kept'],
    ['When Corvane said it will close a plant, sales will drop.', 'business_forecast'],
    // a guess is a guess by any adverb
    ...['reportedly', 'allegedly', 'plausibly', 'arguably', 'predictably', 'ultimately'].map((word) => [`Corvane will ${word} close its Dunmore plant.`, 'business_forecast']),
    ['Corvane will also close its Dunmore plant.', 'kept'],
    // how the item prints the act: many ways are a plan …
    ...['Corvane signed a letter of intent to close its Dunmore plant.', 'Corvane filed notice with the state to close its Dunmore plant.', 'Corvane has begun the process to close its Dunmore plant.', 'Corvane won board backing to close its Dunmore plant.', 'Corvane is closing its Dunmore plant.', 'The Dunmore plant, which Corvane will close in May, employs 400.',
      'Corvane declined to give a figure but will close its Dunmore plant.', 'Corvane did not find a buyer, so it will close its Dunmore plant.', 'Corvane, whose sales could fall, will close its Dunmore plant.', 'Corvane scrapped its bonus and will close its Dunmore plant.', 'Pump Maker Corvane to Close Dunmore Plant', 'Corvane Inc. said it will close its Dunmore plant.']
      .map((item) => ['Corvane will close its Dunmore plant.', 'kept', item]),
    // … and more are none: a guess, a rumor, an old plan, a condition, a plan of someone else's
    ...['Corvane is unlikely to close its Dunmore plant.', 'Corvane is reluctant to close its Dunmore plant.', 'It is unclear whether Corvane will close its Dunmore plant.', 'It is too early to say if Corvane will close its Dunmore plant.', 'Dealers predicted Corvane will close its Dunmore plant.', 'Corvane is expected to close its Dunmore plant.', 'Workers fear Corvane will close its Dunmore plant.',
      'There is speculation that Corvane will close its Dunmore plant.', 'Corvane will close its Dunmore plant only if orders fall again.', 'Corvane once planned to close its Dunmore plant.', 'Corvane planned to close its Dunmore plant but changed course.', 'Corvane rejected a report that it will close its Dunmore plant.', 'Corvane will close its Dunmore plant, a rival claimed.', 'Halden will close its Dunmore plant.', 'Halden said it will close its Dunmore plant.', 'Corvane was close to a plan to close its Dunmore plant in 2019.']
      .map((item) => ['Corvane will close its Dunmore plant.', 'business_forecast', item]),
    ['Corvane will close its Dunmore plant if orders fall again.', 'kept', 'Corvane will close its Dunmore plant if orders fall again.'],
    // one who used to speak for the company speaks for no one, and "its" needs a company before it
    ['Corvane\'s former chief executive said the company expects pump sales to fall.', 'business_forecast'],
    ['A former chief executive of Corvane said the company expects pump sales to fall.', 'business_forecast'],
    ['Its chief executive said the company expects pump sales to fall.', 'business_forecast'],
    ['Halden\'s valve sales fell, and its chief executive said it expects them to fall again.', 'kept'],
    // a company's word on its own market is about the market it sells in; an entry in its books is no price
    ['Corvane said it expects the market to recover next year.', 'kept'],
    ['Corvane said it expects the stock market to recover next year.', 'stock_forecast'],
    ['Corvane said it expects to record a valuation allowance of $40 million.', 'kept'],
    // behind an act that passes only because the item prints it, someone or something with a verb of its own has to stand in the item too
    ...['and customers flee', 'and its customers leave', 'and dealers walk away', 'and rivals pounce', 'and the town loses its biggest employer', 'and send farms to Halden', 'and send farms to rivals', 'and hand Tellmark the market', '- customers flee', ', which leaves it weaker',
      // a word of the past inside it does not make it told as done
      'and boost its battered margins', 'and free up much-needed cash', 'and win back disappointed farms', 'and leave farms disappointed', 'and become a leaner, focused company', 'and hand rivals the orders it had', 'and its battered margins recover', 'and troubled dealers flee', 'and rivals that had struggled gain',
      'and shed a site that drained cash', 'and leaves dealers stranded', 'and battered demand recovers', 'and Halden buys a battered brand', 'and rivals quickly fill emptied yards', 'and relieved lenders extend credit',
      // the same with verbs that stand on no list, so that where a word stands is all there is to tell by
      'and rivals quickly occupy emptied yards', 'and relieved lenders loosen terms', 'and its battered brand fights on', 'and sales in battered Ohio vanish', ', which means its margins stay squeezed', '- its margins stay squeezed']
      .map((tail) => [`Corvane will close its Dunmore plant ${tail}.`.replace(' ,', ','), 'business_forecast', CORVANE]),
    ['Corvane will close its Dunmore plant and dealers get their parts from Akron.', 'kept', 'Corvane said it will close its Dunmore plant in May. Dealers will get parts from Akron.'],
    ['Corvane will close its Dunmore plant and cut 300 jobs.', 'kept', 'Corvane said it will close its Dunmore plant in May. About 300 workers will be let go.'],
    ['Corvane will close its Dunmore plant and depot.', 'kept', 'Corvane said it will close its Dunmore plant in May. The depot will close too.'],
    ['Corvane will close its Dunmore plant and depot.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May.'],
    // told as done, by its own verb: a fact of its own, which the item need not print
    ...['and has told dealers', ', and the union has sued', ', and Halden bought the site', '; its lenders agreed', ', which opened long ago', 'and gave no reason', 'but kept its Akron plant open', ', and farms said orders fell', ', and that ended a dispute', ', and most accepted', ', and work there has stopped', ', and the strike ended']
      .map((tail) => [`Corvane will close its Dunmore plant ${tail}.`.replace(' ,', ',').replace(' ;', ';'), 'kept', CORVANE]),
    // a word said twice proves nothing twice
    ['Corvane will close its Dunmore plant and loyal farms win back farms.', 'business_forecast', 'Corvane said it will close its Dunmore plant in May. Farms cut orders last month.'],
    ['Corvane will close its Dunmore plant, which makes valves.', 'kept', 'Corvane said it will close its Dunmore plant in May. The plant turns out valves.'],
    ['Corvane will close its Dunmore plant and share the savings with dealers.', 'kept', 'Corvane said it will close its Dunmore plant in May. It will share the savings with dealers.'],
    ['Corvane will recall 9,000 pumps and replace the seals at no cost.', 'kept', 'Corvane will recall 9,000 pumps. It will replace the seals for free.'],
    ['Corvane said it will close its Dunmore plant, resulting in a $40 million charge.', 'kept', 'Corvane said it will close its Dunmore plant and record a $40 million charge.'],
    // an aim or a result is printed only as one still to come
    ['Corvane will close its Dunmore plant to lift profit.', 'business_forecast', 'Corvane will close its Dunmore plant. A tax gain lifted profit last quarter.'],
    ['Corvane will close its Dunmore plant to lift profit.', 'kept', 'Corvane will close its Dunmore plant. The move will lift profit, it said.'],
    ['Corvane said it expects sales to fall as profit will shrink.', 'business_forecast', 'Corvane said it expects sales to fall. Profit shrank, forcing it to act.'],
    // a question ends at whatever joins the next clause to it, and what it left unsaid is not its word
    ...['what comes next and margins are set to shrink', 'when the plant closes and profit will be far lower', 'how it sees demand and profit will collapse', 'what it paid with margins sure to shrink', 'what it will save with margins under threat', 'what it will save with demand doomed to fall', 'what it paid - profit will be far lower', 'why it closed the plant while sales will fall']
      .map((asked) => [`Corvane did not say ${asked}.`, 'business_forecast', CORVANE]),
    ...['what comes next', 'who will run the unit', 'when output will resume after the strike', 'why it expects pump sales to fall', 'when the merger with Halden will close', 'what the talks with Halden will cover', 'when stores with the faulty pump will restock'].map((asked) => [`Corvane did not say ${asked}.`, 'kept']),
    // an aside before the verb of saying, and whose word an "it said" is
    ['Corvane, a pump maker, also said it expects pump sales to fall.', 'kept'],
    ['Halden raised prices and Corvane will lose sales, it said.', 'business_forecast'],
    ['For the second time this year Halden said it expects its valve sales to fall.', 'kept'],
  ])('%s -> %s', (line, wanted, itemText) => {
    expect(reasonOf(line, itemText === undefined ? {} : { itemText })).toBe(wanted);
  });

  // WHAT STANDS BESIDE THE ACT, built from its parts: whoever it is told of, and a verb of what comes with a word of the past
  // somewhere behind it (refused), or a verb of the past (kept, though the item is silent). The answer is known by construction.
  const beside = (who, does, wanted) => who.flatMap((w) => does.map((d) => `Corvane will close its Dunmore plant and ${w} ${d}.`)).filter((line) => reasonOf(line, { itemText: CORVANE }) !== wanted);
  it('a word of the past that is not the verb makes nothing told as done', () => {
    expect(beside(['its margins', 'rivals', 'its remaining plants', 'sales in Ohio'], ['stay squeezed', 'gain lost ground', 'return to what was a slow pace', 'shun a battered brand', 'end up weakened', 'keep the farms it won'], 'business_forecast')).toEqual([]);
    expect(beside(['the company', 'demand', 'Halden', 'its pump unit', 'the town', 'it'], ['stays squeezed', 'regains lost ground', 'emerges strengthened', 'returns to what was a slow pace', 'languishes in battered markets', 'keeps the farms it won'], 'business_forecast')).toEqual([]);
  }, 60_000);
  it('and whoever the past verb is told of, it stays a fact of its own', () => {
    expect(beside(['the union', 'the pump workers union', 'a federal judge', 'the town\'s council', 'farms in Ohio', 'Halden Capital Partners Inc', 'workers at the site', 'two rivals', 'its sales chief'], ['sued', 'voted against it', 'already objected', 'did not object', 'took a loss', 'said no'], 'kept')).toEqual([]);
  }, 60_000);

  // HOW THE ITEM PRINTS THE ACT, built from its parts, so that the right answer is known: what opens the sentence, how the plan
  // is told, and what goes on behind it. Only what stands over the act turns it around, doubts it or sets it on a condition.
  const OPENS = ['', 'After cutting its forecast ', 'To ease investor fears ', 'As many had expected, ', 'With no interest from buyers ', 'After months of speculation ', 'It is unclear how many will go, but ', 'A day after it denied a rumor about its chief, ', 'As feared, ', 'Under pressure from Halden Capital, '];
  const A_PLAN = ['Corvane will', 'Corvane said that it will', 'Corvane\'s board backed a plan to', 'The company\'s board backed the decision to', 'Corvane, which cut jobs in June, said it will', 'Corvane, citing weak demand, will', 'Corvane won approval to', 'Corvane confirmed reports that it will', 'Corvane warned that it will', 'the pump maker will'];
  const GOES_ON = ['', ', which provided 300 jobs', ', its only in Ohio', ' and move the work to a site provided by the state', ' and will offer transfers to workers if they apply', ', a move analysts had expected', ' but dropped a second round of cuts', ', if only to please its lenders', ', a step it had once ruled out', ' in May, if not sooner'];
  const NO_PLAN = ['Corvane may', 'Dealers predicted Corvane will', 'Dealers fear that Corvane will', 'A report that Corvane will', 'It is unclear whether Corvane will', 'Corvane, analysts predict, will', 'Corvane denied it will', 'Corvane will not', 'Corvane has no plans to', 'Corvane moved to block a plan to', 'Corvane voted down a plan to', 'Corvane put off its plan to', 'Corvane paused its plan to', 'Corvane walked away from a deal to',
    'Corvane was urged to', 'Corvane once planned to', 'A union official warned that Corvane will', 'A union claims Corvane will', 'Corvane is under pressure to say it will', 'Halden, a Corvane supplier, will', 'Halden, which buys from Corvane, said it will', 'Halden\'s board backed a plan to', 'Halden told Corvane it will'];
  const UNDONE = [' should talks fail', ' if orders fall again', ' unless it finds a buyer', ' only if the city pays', ', a rival claimed', ', analysts believe', ' but changed course', ', but later dropped the plan'];
  /** The items built from these parts on which the sentence does not get the wanted answer. */
  const wrongOn = (wanted, openings, plans, ends) => openings.flatMap((o) => plans.flatMap((p) => ends.map((end) => `${o}${p} close its Dunmore plant${end}. Halden makes valves.`)))
    .map((item) => item[0].toUpperCase() + item.slice(1)).filter((itemText) => reasonOf('Corvane will close its Dunmore plant.', { itemText }) !== wanted);

  it.each(OPENS)('a plan the item prints is one whatever goes on behind it, opened by "%s"', (opener) => {
    expect(wrongOn('kept', [opener], A_PLAN, GOES_ON)).toEqual([]);
  }, 60_000);

  it.each(OPENS)('and a guess, a refusal, an old plan or another company\'s is none, opened by "%s"', (opener) => {
    expect(wrongOn('business_forecast', [opener], NO_PLAN, GOES_ON.slice(0, 4))).toEqual([]);
  }, 60_000);
  it('and what takes it back behind it, or sets it on a condition, makes it none', () => {
    expect(wrongOn('business_forecast', ['', 'After cutting its forecast, '], A_PLAN, UNDONE)).toEqual([]);
    expect(wrongOn('business_forecast', ['If orders fall again, ', 'Unless it finds a buyer, '], A_PLAN, [''])).toEqual([]);
    // "the pump maker" is whoever the sentence is about: Halden here, and the plan's company there
    expect(wrongOn('business_forecast', ['Over at Halden ', 'In a filing by Halden, '], ['the pump maker will', 'the pump maker said it will'], [''])).toEqual([]);
    expect(wrongOn('kept', ['In a letter to Halden, ', 'After a bid from Halden, '], ['the pump maker will', 'the pump maker said it will'], [''])).toEqual([]);
  }, 60_000);
});

// WHAT IS SET, and forecasts no sales, orders or profit: a change of people, the terms of a deal, a repair, a product's day, an
// act told in other words. Each kind of news with an item of its own, facts of it that are kept, and, on the same item, sentences
// of the same shape that say more than it does. On the item of another kind of news the same facts are refused, where they tell
// what will come.
const NEWS = {
  'a change of people': ['Corvane said finance chief Joan Petty will step down on June 30. Alan Voss, who runs its valve unit, will succeed Petty. Petty will stay on as an adviser until the end of the year. Chief Executive Mark Oyelaran will retire in 2028.', [
    'Corvane\'s finance chief, Joan Petty, will step down in June.', 'Alan Voss will succeed Joan Petty as Corvane\'s finance chief.', 'Alan Voss, who runs Corvane\'s valve unit, will become finance chief.', 'Joan Petty will stay on as an adviser until the end of the year.', 'Corvane\'s chief executive will retire in 2028.', 'Corvane will replace its finance chief in June.',
  ], [
    'Alan Voss will run a leaner company.', 'Alan Voss will run Corvane more profitably.', 'Alan Voss will become the chief who saves Corvane.', 'Alan Voss will lead Corvane to a recovery.', 'Alan Voss will return Corvane to growth.', 'Alan Voss will replace Petty\'s caution with growth.', 'Alan Voss will become a strong finance chief.', 'Alan Voss will succeed at Corvane.', 'Joan Petty will leave dealers short.', 'Joan Petty will step down in June, leaving a hole.', 'Joan Petty will retire and take the growth with her.',
    'Corvane will replace its finance chief and recover.', 'Dealers will leave in June.', 'Investors will step aside.', 'Its biggest customer will leave in June.', 'Corvane will become a stronger company.', 'Corvane will stay on top.', 'A rival will take over.',
  ]],
  'the terms of a deal': ['Corvane agreed to merge with Osborne Valve in an all-stock deal. Osborne holders will receive 0.41 Corvane share for each share they own and will hold 32% of the combined company. The combined company will be called Corvane Osborne and will be based in Tulsa. Corvane holders will vote on the deal in May. Corvane would pay a fee of $280 million if it walks away. It may look for a better offer until January 20.', [
    'Osborne holders will receive 0.41 Corvane share for each share they own.', 'Osborne holders will own 32% of the combined company.', 'The combined company will be called Corvane Osborne.', 'The combined company will be based in Tulsa.', 'Corvane holders will vote on the deal in May.', 'Corvane may look for a better offer until January.',
  ], [
    'Osborne holders will get a half share of nothing.', 'Corvane holders will vote in line with the board.', 'Corvane will receive a lift in sales from the deal.', 'The combined company will be based in a cheaper city.', 'Osborne holders will get less than they hoped.', 'Corvane holders will get burned.', 'Holders will own a weaker company.', 'Osborne holders will receive 0.41 share and lose money.', 'Holders will receive one share of a weaker company.', 'The combined company will be called a winner.', 'The combined company will be stronger.', 'The combined company will be worth more.', 'Corvane holders will vote with their feet.', 'Corvane holders will vote in favor of the deal in May.', 'Corvane holders will vote on the deal with their feet.',
    'Corvane will be sold in pieces.', 'Corvane will be bought.', 'Corvane may look weaker until January.', 'The merger will pay off.', 'Corvane and Osborne Valve will struggle.', 'Corvane and Wall Street expect sales to fall.',
  ]],
  'a buyout': ['A group led by Merrick Capital agreed to buy Corvane for $62 a share in cash, or $7.3 billion. The company will be taken private and keep its name. Corvane was founded in 1951.', [
    'Corvane will be bought by a group led by Merrick Capital for $7.3 billion.', 'Corvane is being bought by a group led by Merrick Capital.', 'Corvane will be taken private by a group led by Merrick Capital.', 'Corvane holders will get $62 in cash for each share.',
  ], [
    'Corvane is being bought by bargain hunters.', 'Corvane will be bought on weakness.', 'Corvane will be taken down by its debt.', 'Corvane is being sold off.', 'Corvane holders will get more than the shares are worth.',
  ]],
  'a recall': ['Corvane is recalling 61,000 pumps because they can overheat. Owners should stop using them and call Corvane for a free repair. Dealers will replace the circuit board at no cost. Letters go out on February 2. Owners can choose a refund or a credit.', [
    'Dealers will replace the circuit board at no cost.', 'Owners will get a free repair.', 'Corvane will send letters to owners in February.', 'Corvane will give owners a refund or a credit.', 'Corvane recalled 61,000 pumps because they may overheat.', 'Owners can choose a refund or a credit.',
  ], [
    'Dealers will replace Corvane with a rival after the recall.', 'Dealers will replace the company at no cost.', 'Dealers will replace the circuit board at no cost and lose money.', 'Owners will get tired of repairs.', 'Owners will get a free repair and buy from a rival.', 'Owners will be told little and leave.', 'Customers will get a better deal elsewhere.', 'Corvane will send letters and lose buyers.', 'Corvane will send customers to its rivals.',
    'The recall will hurt sales because buyers may leave.', 'Corvane recalled 61,000 pumps, and customers can be lost.', 'Corvane will repair its image.',
  ]],
  'what goes back to holders': ['Corvane raised its quarterly dividend to 48 cents a share from 45 cents, payable on March 20. The board also approved a $4 billion buyback. Corvane will split its stock 5-for-1 in June.', [
    'Corvane will pay a quarterly dividend of 48 cents a share in March.', 'Corvane will buy back up to $4 billion of its shares.', 'Corvane plans a 5-for-1 stock split in June.', 'Holders will get 48 cents a share in March.',
  ], [
    'Corvane will raise its dividend again next year.', 'Corvane will raise its dividend for years.', 'Corvane will buy back up to $4 billion of its shares and lift the price.', 'Corvane plans a comeback in June.', 'Corvane plans a better year.', 'Holders will get 48 cents a share and more next year.', 'Corvane will pay a dividend that will grow.', 'The buyback will support the shares.',
  ]],
  'a new product': ['Corvane unveiled a $249 pump that works without a wire. It will go on sale in April at 4,000 stores. The company said it will stop making two older models. It delayed its next farm pump to May 2027.', [
    'Corvane will sell the new pump from April for $249.', 'Corvane will start selling a $249 pump in April.', 'Corvane will put a $249 pump on sale in April.', 'Corvane will release its next farm pump in May 2027.', 'Corvane will stop making two older models.',
  ], [
    'Corvane will sell every pump it can make.', 'Corvane will release the best pump in its class.', 'Corvane will start selling more pumps.', 'Corvane will start making money again.', 'Corvane will sell out in April.', 'Corvane will sell more than its rival.', 'Corvane will put pressure on sale prices.', 'Corvane will release weaker results.', 'Corvane will launch a price war.', 'Corvane will stop making two older models and lose buyers.', 'Corvane will put a $249 pump on sale in April and beat its rival.', 'The new pump will be a hit.',
  ]],
  'an index': ['Corvane will be added to the S&P 500 before trading opens on January 9. It will replace Dorsey Mills. Funds that track the index hold about $11 trillion.', [
    'Corvane will join the S&P 500 in January.', 'Corvane will replace Dorsey Mills in the S&P 500.', 'Corvane will be added to the S&P 500 in January.',
  ], [
    'Corvane will be added to buy lists.', 'Corvane will join the winners.', 'Corvane will join the S&P 500 and climb.', 'Corvane will join the S&P 500 in January, lifting its shares.', 'Corvane will replace Dorsey Mills as the best stock in the group.', 'Index funds will have to buy Corvane shares.',
  ]],
  'a layoff and a loan that falls due': ['Corvane will cut 1,900 jobs, or 9% of its staff, by the end of March. Its chief told workers that the company had hired too fast. Corvane has $1.7 billion of debt due next year. The company said it is in talks with banks to extend a loan.', [
    'About 1,900 Corvane workers will lose their jobs by the end of March.', 'Corvane will lay off 9% of its staff by the end of March.', 'Corvane\'s chief told workers the company had hired too fast.', 'Corvane has $1.7 billion of debt due next year.', 'Corvane is in talks with banks to extend a loan.',
  ], [
    'Corvane will cut its losses.', 'Corvane will cut into profit.', 'Corvane will lose customers next year.', 'Corvane\'s debt will fall due and sink it.', 'Corvane will cut 1,900 jobs and come back stronger.', 'Corvane is cutting its way to growth.',
  ]],
  'a plant and a grant': ['Corvane will build a $1.1 billion plant in Georgia. The plant will open in 2028 and employ 900 people. Georgia is giving the company $90 million in tax breaks. Corvane is opening 60 stores next year. It asked the state to let it raise its rates by 7.5% in May.', [
    'Corvane will build a $1.1 billion plant in Georgia that will employ 900 people.', 'Corvane will get $90 million in tax breaks from Georgia.', 'Corvane is opening 60 stores next year.', 'Corvane wants to raise its rates by 7.5% in May.', 'The plant will be built in Georgia.',
  ], [
    'Corvane will open new markets next year.', 'Corvane is opening a new era next year.', 'Corvane will build a new future in Georgia.', 'Corvane will build a plant in Georgia that will employ 900 people and lift profit.', 'Corvane will get $90 million in orders.', 'Corvane will get $90 million in tax breaks and earn more.', 'Corvane will employ fewer people.', 'Corvane will open lower.', 'Corvane will slow in 2028.', 'The plant will be hit by strikes.', 'The plant will be a success.', 'Orders will be cut next year.', 'Corvane is opening a lead over its rivals next year.',
  ]],
  'two companies at one thing': ['Corvane and Arcady Motors signed a deal to develop a pump for electric cars. Corvane will invest $400 million in a line for it in Oregon.', [
    'Corvane will develop a pump for electric cars with Arcady Motors.', 'Corvane and Arcady Motors will develop a pump for electric cars.', 'Corvane will invest $400 million in Oregon.',
  ], [
    'Corvane will develop into a leader.', 'Corvane will develop cracks.', 'Corvane will develop a pump for electric cars and win the market.', 'Corvane will invest $400 million in Oregon and get little back.', 'Corvane and Arcady Motors will beat their rivals.',
  ]],
  'a site, its work and its people': ['Corvane is starting construction of a 600-acre plant in Nevada next spring. The work will take about three years. Each of its two lines will employ about 40 people. Workers laid off in Ohio will receive 12 weeks of severance; those who decline to move will get severance as well.', [
    'Corvane is starting construction of a plant in Nevada next spring.', 'The work will take about three years.', 'Each line will employ about 40 people.', 'Laid-off workers will receive 12 weeks of severance.', 'Workers who decline to move will get severance.', 'The plant will cover 600 acres.',
  ], [
    'The work will take its toll on Corvane.', 'The work will take about three years and drain its cash.', 'Each line will employ about 40 people and lift profit.', 'The plant will have its best year.', 'Laid-off workers will receive little.', 'Workers who decline to move will hurt output.', 'Corvane is starting a new chapter next spring.',
  ]],
  'an act told of the thing it is done to': ['Corvane will close its Dunmore plant in May and open a plant in Texas in 2028. It will release its next farm pump in April. Corvane will move production to Ohio in June.', [
    'The Dunmore plant will close in May.', 'Corvane\'s Dunmore plant will close in May.', 'The Texas plant will open in 2028.', 'The next farm pump will come out in April.', 'Corvane\'s next farm pump will go on sale in April.', 'Production will move to Ohio in June.',
  ], [
    'The Dunmore plant will close the gap with its rivals.', 'The Dunmore plant will close in May and hurt sales.', 'The Dunmore plant will close weaker in May.', 'The Dunmore plant will close for good in May.', 'The Texas plant will open the door to growth.', 'The next farm pump will come out ahead.', 'Production will start to recover in June.', 'Its lead will close in May.', 'Its order gap will close in May.', 'Dealers will open in 2028.', 'Halden\'s plant will close in May.', 'The slide will stop in May.',
  ]],
  'shares as things': ['Merrick Capital will complete its purchase of Corvane in March. Corvane\'s shares will be delisted in March and will stop trading on the New York exchange. Each share will be converted into $62 in cash. Corvane will move its main listing to London in May.', [
    'Corvane\'s shares will be delisted in March.', 'Corvane\'s shares will stop trading on the New York exchange.', 'Corvane\'s main listing will move to London in May.',
  ], [
    'Corvane\'s shares will be lifted in March.', 'Corvane\'s shares will start trading lower.', 'Corvane\'s shares will trade on hope.', 'Corvane\'s shares will be delisted in March and fall.', 'Corvane\'s shares will stop falling in March.', 'Corvane\'s shares will be split between hope and fear.',
  ]],
  'contracts, lenders and users': ['Corvane\'s contract with the Army will expire in June. Under the plan, lenders will take over the company and forgive $2 billion of its debt. Customers hit by the breach will get two years of free credit monitoring. Customers will no longer pay a fee for repairs. Corvane will take a charge of $420 million for closing its Dunmore plant. It will start showing ads on its pumps in March.', [
    'Corvane\'s contract with the Army will expire in June.', 'Lenders will take over Corvane and forgive $2 billion of its debt.', 'Customers hit by the breach will get two years of free credit monitoring.', 'Customers will no longer pay a fee for repairs.', 'Corvane will take a $420 million charge for closing its Dunmore plant.', 'Corvane will show ads on its pumps in March.',
  ], [
    'Lenders will take over Corvane and run it down.', 'Customers will no longer pay up.', 'Customers will no longer pay for Corvane\'s mistakes.', 'Corvane\'s contract with the Army will expire in June and hurt sales.', 'Corvane will take a $420 million hit.', 'Corvane\'s luck will run out in June.', 'Customers hit by the breach will get even.', 'Customers hit by the breach will get two years of trouble.', 'Corvane will show its rivals how in March.',
  ]],
  'court and an agency': ['A jury ordered Corvane to pay $310 million over a valve patent. Corvane said it will ask the judge to throw out the verdict. The judge will hear arguments on February 9. The agency accepted Corvane\'s filing and will decide by September 14. Corvane must also pay a fine or face charges.', [
    'Corvane will ask a judge to throw out a $310 million verdict.', 'The judge will hear arguments against the verdict in February.', 'The agency accepted the filing and will decide by September.', 'Corvane must pay a fine or face charges.',
  ], [
    'The agency will decide in Corvane\'s favor.', 'The agency accepted the filing and will approve it.', 'The judge will hear arguments and side with the rival.', 'Corvane must win or face weaker sales.', 'Corvane faces a loss of sales.', 'Corvane will pay for its mistakes.', 'The verdict will hurt Corvane.', 'Investors accepted the news and will decide in June.',
  ]],
};
describe('3b. what is set and forecasts no figure of the business: kept when the item prints it, and nothing more than it prints', () => {
  it.each(Object.entries(NEWS).flatMap(([kind, [item, lines]]) => lines.map((line) => [kind, line, item])))('%s, kept: %s', (kind, line, itemText) => {
    expect(judged(line, { itemText })).toEqual(kept(line));
  });
  it.each(Object.entries(NEWS).flatMap(([kind, [item, , lines]]) => lines.map((line) => [kind, line, item])))('%s, refused: %s', (kind, line, itemText) => {
    expect(reasonOf(line, { itemText })).not.toBe('kept');
  });
  it('and none of them passes on an item that does not print it', () => {
    const toCome = Object.values(NEWS).flatMap(([, lines]) => lines).filter((line) => /\b(?:will|plans|wants|is opening)\b/.test(line));
    expect(toCome.length).toBeGreaterThan(30);
    expect(toCome.filter((line) => reasonOf(line, { itemText: 'Corvane makes pumps in Ohio. Corvane said it expects pump sales to fall this year.' }) === 'kept')).toEqual([]);
  });

  // "IS MAKING" AND "WILL MAKE" ARE READ BY ONE RULE: a figure of speech, a result or a judgment is no act, now or later.
  const PLAIN = 'Corvane will build a plant and create 400 jobs. It will give workers a bonus, run three plants, manage a fourth, use gas at all four and form a team for safety. It will finish a new line in May and complete its purchase of Tellmark. It will defend itself in court and set up a hub in Denver.';
  it.each(['create value for holders', 'create its own problems', 'give up ground', 'give holders hope', 'build momentum', 'build a moat', 'form a base', 'run out of cash', 'run into trouble', 'run well', 'manage its decline', 'manage well', 'use up its goodwill', 'finish strong', 'finish last', 'complete its turnaround', 'defend its lead', 'set up a rebound', 'separate itself from the pack', 'make a comeback', 'make progress', 'make a mistake', 'pass its rivals', 'clean up its act', 'lend support to the shares'])('"will %s" and "is …ing" are refused', (act) => {
    const [verb, ...rest] = act.split(' ');
    const ing = { run: 'running', set: 'setting', give: 'giving', use: 'using', manage: 'managing', create: 'creating', make: 'making', complete: 'completing', separate: 'separating' }[verb] ?? `${verb}ing`;
    expect([reasonOf(`Corvane will ${act}.`, { itemText: PLAIN }), reasonOf(`Corvane is ${[ing, ...rest].join(' ')}.`, { itemText: PLAIN })]).not.toContain('kept');
  });
  it.each(['Corvane is running three plants.', 'Corvane is building a plant in Ohio.', 'Corvane is giving workers a bonus.', 'Corvane is hiring at its Ohio plant.', 'Corvane is cutting its sales forecast.', 'Corvane is spending more on data centers this year.', 'Corvane is raising prices by 2% in January.', 'Corvane is cooperating with the agency.', 'Corvane is making pumps at two plants.', 'Corvane is defending itself in court.'])('and a plain one is kept: %s', (line) => {
    expect(judged(line)).toEqual(kept(line));
  });

  // An act told of the thing it is done to, in the item or in the sentence: each thing the item has to do for it, one at a time
  it.each([
    // an act of the company's that the item tells of the thing it is done to
    ['Corvane will renew existing service plans.', 'kept', 'Existing service plans will be renewed, the company said.'],
    ['Corvane will renew existing service plans.', 'business_forecast', 'Dealers doubt existing service plans will be renewed. Corvane makes pumps.'],
    ['Corvane will renew existing service plans.', 'business_forecast', 'Existing service plans will be renewed by Halden. Corvane makes pumps.'],
    ['Corvane will renew existing service plans.', 'business_forecast', 'Existing service plans will not be renewed. Corvane makes pumps.'],
    // and the other way round: a thing by its name, used as one in the item
    ['The next pump will arrive in May.', 'kept', 'Corvane will release its next pump in May.'],
    ['Deep Harbor will come out in May.', 'kept', 'Corvane will release the film Deep Harbor in May.'],
    ['Relief will come out in May.', 'business_forecast', 'Corvane will release the film Deep Harbor in May. Relief workers left.'],
    ['The Ohio line will start to recover in May.', 'business_forecast', 'The Ohio line will start to recover in May. Corvane makes pumps.'],
    ['The slide in the shares will stop in May.', 'stock_forecast', 'The slide in the shares will stop in May.'],
    // the thing itself, and what is no thing and no act
    ['The purchase will be paid by workers.', 'business_forecast', 'Corvane makes pumps in Ohio. Workers will return to the plant in May.'],
    ['The pump will be replaced by a better one.', 'business_forecast', 'The pump will be replaced by a better one. Corvane makes pumps.'],
    ['The pump will be replaced in May.', 'kept', 'Corvane said the pump will be replaced in May.'],
    ['The app will be made irrelevant.', 'business_forecast', 'The app will be made irrelevant. Corvane makes pumps.'],
    ['Corvane will start to dominate the trade.', 'value_word', 'Corvane will start selling pumps in May. Corvane is in the trade.'],
    ['Corvane will write off the year.', 'business_forecast', 'Corvane will write off $200 million this year.'],
    ['Corvane will repay a loan that comes due in May.', 'kept', 'Corvane sold $1.5 billion of notes. It will use the money to repay a loan that comes due in May.'],
    ['Corvane will show ads on its pumps.', 'business_forecast', 'Corvane will stop showing ads on its pumps in March.'],
    ['Corvane dropped its bid and is buying its own shares again.', 'kept', 'Corvane will go back to buying its own shares after dropping its bid.'],
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });

  // Who plans, and who only may be the company
  it.each([
    ['The union plans to strike.', 'business_forecast'],
    ['The bank plans to cut its rating.', 'business_forecast'],
    ['Dealers plan to cut orders.', 'business_forecast'],
    ['Corvane\'s profit fell, and the insurer said it expects storm claims of $400 million.', 'kept', 'Corvane said storm claims will reach $400 million. The insurer has paid half of them.'],
    ['Corvane\'s profit fell, and the insurer said it expects storm claims of $400 million.', 'business_forecast', 'Corvane\'s profit fell. Halden said storm claims will reach $400 million. The insurer has paid half of them.'],
    ['The insurer said it expects storm claims of $400 million.', 'business_forecast', 'Corvane said storm claims will reach $400 million. The insurer has paid half of them.'], // the sentence does not say who
    ['Corvane\'s board will review whether to sell its valve unit.', 'kept', 'Corvane reached a truce with the fund. The board will review whether to sell the valve unit.'],
    ['Halden\'s board will review whether to sell its valve unit.', 'business_forecast', 'Corvane reached a truce with the fund. The board will review whether to sell the valve unit.'],
    ['Corvane\'s board will stay calm.', 'business_forecast', 'Corvane reached a truce with the fund. The board will review whether to sell the valve unit.'],
    // the item has to tell it of the same one, and of someone who holds a job
    ['Investors will step aside.', 'business_forecast', 'Investors cheered when Corvane said its finance chief will step down.'],
    ['Profit will be made in May.', 'business_forecast', 'Corvane said it will make pumps at a profit from May.'],
    ['The combined company will be called a leader in valves.', 'business_forecast', 'The combined company will be called Corvane Osborne, a leader in valves, the two said.'],
    ['Corvane will be bought by Merrick Capital.', 'business_forecast', 'Halden will buy a motor maker from Merrick Capital. Corvane makes pumps.'],
    // told in other words: near the thing itself, and as no other company's
    ['Corvane will sell the pump from April.', 'kept', 'Corvane unveiled a pump. It will go on sale in April.'],
    ['Corvane will sell its valve unit.', 'business_forecast', 'Corvane unveiled a pump. It will go on sale in April.'],
    ['Corvane will sell the pump from April.', 'business_forecast', 'Halden unveiled a pump. Halden\'s pump will go on sale in April. Corvane makes valves.'],
    ['Corvane will add a second line.', 'kept', 'Corvane will build a second line at its Ohio plant.'],
    ['Corvane is minting money.', 'value_word'],
    ['Corvane is expecting pump sales to fall this year.', 'kept'],
    ['Corvane is expected to miss its goal.', 'business_forecast'],
    ['Corvane is expected to close its plant.', 'business_forecast'],
    ['Corvane and Wall Street expect sales to fall.', 'business_forecast'],
    ['Corvane says it needs $600 million by June.', 'kept'],
    ['Corvane says it needs more time to finish its report.', 'kept'],
    ['Corvane needs more time.', 'value_word'],
    ['Corvane needs $600 million to survive.', 'value_word'],
  ])('%s -> %s', (line, wanted, itemText) => {
    expect(reasonOf(line, itemText === undefined ? {} : { itemText })).toBe(wanted);
  });
});

describe('3c. what is set passes only as the item tells it: as settled, and with nothing added', () => {
  // one kind of thing for every excuse: who, the verb and the rest
  const SET = [
    ['a change of people', 'Joan Petty', 'step down', 'as chief executive in June'],
    ['an arranged thing', 'The new company', 'be based', 'in Tulsa in June'],
    ['an act told of its thing', 'The new pump', 'go on sale', 'in June'],
    ['what users get', 'Owners', 'get', 'a free repair in June'],
    ['the terms of a deal', 'Holders', 'receive', '0.4 share of Halden for each share in June'],
    ['how long it takes', 'Repairs', 'take', 'eight weeks from June'],
    ['a contract', 'The contract', 'expire', 'in June'],
    ['a site', 'The plant', 'employ', '400 people from June'],
    ['an official body', 'The agency', 'rule', 'on the merger in June'],
    ['the company itself', 'Corvane', 'close', 'its Dunmore plant in June'],
  ];
  const low = (who) => (/^(?:The|Owners|Holders|Repairs)\b/.test(who) ? who[0].toLowerCase() + who.slice(1) : who);
  const itemOf = (told) => `Corvane makes pumps. ${told} Corvane has 4,000 workers. Halden is a rival.`;
  const rowsOf = (ways) => SET.flatMap(([kind, ...x]) => Object.entries(ways).map(([way, make]) => [kind, way, `${x[0]} will ${x[1]} ${x[2]}.`, make(...x)]));

  it.each(rowsOf({
    'may': (w, v, r) => `${w} may ${v} ${r}.`,
    'could, an analyst said': (w, v, r) => `An analyst said ${low(w)} could ${v} ${r}.`,
    'would, under one plan': (w, v, r) => `Under one plan ${low(w)} would ${v} ${r}.`,
    'is expected to': (w, v, r) => `${w} is expected to ${v} ${r}.`,
    'dealers expect it to': (w, v, r) => `Dealers expect ${low(w)} to ${v} ${r}.`,
    'an analyst predicted': (w, v, r) => `${w} will ${v} ${r}, an analyst predicted.`,
    'if': (w, v, r) => `${w} will ${v} ${r} if a judge agrees.`,
    'the company denied it': (w, v, r) => `The company denied a report that ${low(w)} will ${v} ${r}.`,
    'a union wants it to': (w, v, r) => `A union wants ${low(w)} to ${v} ${r}.`,
    'will not': (w, v, r) => `${w} will not ${v} ${r}.`,
    // an outsider's word, before it, beside it and behind it
    'sources said': (w, v, r) => `${w} will ${v} ${r}, sources said.`,
    'a person familiar with the matter said': (w, v, r) => `A person familiar with the matter said ${low(w)} will ${v} ${r}.`,
    'two people briefed on it said on Tuesday': (w, v, r) => `${w} will ${v} ${r}, two people briefed on the talks said on Tuesday.`,
    'according to the union': (w, v, r) => `${w}, according to the union, will ${v} ${r}.`,
    'according to people familiar with the matter': (w, v, r) => `${w} will ${v} ${r}, according to people familiar with the matter.`,
    'a union says': (w, v, r) => `A union says ${low(w)} will ${v} ${r}.`,
    'a newspaper reported': (w, v, r) => `A newspaper reported ${low(w)} will ${v} ${r}.`,
    'the report had it that': (w, v, r) => `The report had it that ${low(w)} will ${v} ${r}.`,
    'a draft plan says': (w, v, r) => `A draft plan says ${low(w)} will ${v} ${r}.`,
    'rumors swirled': (w, v, r) => `Rumors swirled on Tuesday: ${low(w)} will ${v} ${r}.`,
    'under a tentative agreement': (w, v, r) => `Under a tentative agreement, ${low(w)} will ${v} ${r}.`,
    'in one scenario': (w, v, r) => `In one scenario, ${low(w)} will ${v} ${r}.`,
    'pending approval by the board': (w, v, r) => `Pending approval by the board, ${low(w)} will ${v} ${r}.`,
    // a news outlet by its name, and those who are named by what they saw or heard
    'Reuters reported': (w, v, r) => `${w} will ${v} ${r}, Reuters reported.`,
    'according to Bloomberg News, behind it': (w, v, r) => `${w} will ${v} ${r}, according to Bloomberg News.`,
    'according to Reuters, before it': (w, v, r) => `According to Reuters, ${low(w)} will ${v} ${r}.`,
    'The Wall Street Journal reported that': (w, v, r) => `The Wall Street Journal reported that ${low(w)} will ${v} ${r}.`,
    'the Journal reported': (w, v, r) => `${w} will ${v} ${r}, the Journal reported.`,
    'a local TV station reported that': (w, v, r) => `Local TV station KSAL reported that ${low(w)} will ${v} ${r}.`,
    'officials familiar with the plans said': (w, v, r) => `${w} will ${v} ${r}, officials familiar with the plans said.`,
    'those briefed on the matter said': (w, v, r) => `${w} will ${v} ${r}, those briefed on the matter said.`,
    'a memo seen by reporters shows': (w, v, r) => `A memo seen by reporters shows ${low(w)} will ${v} ${r}.`,
    'one of them added': (w, v, r) => `Two workers spoke to the paper. ${w} will ${v} ${r}, one of them added.`,
    'a town councilor said': (w, v, r) => `${w} will ${v} ${r}, a town councilor said.`,
    'word is that': (w, v, r) => `Word is that ${low(w)} will ${v} ${r}.`,
    'a study found': (w, v, r) => `${w} will ${v} ${r}, a study found.`,
    'a union spokesman said': (w, v, r) => `${w} will ${v} ${r}, a union spokesman said.`,
    'under a proposal': (w, v, r) => `Corvane has a proposal before regulators. ${w} will ${v} ${r} under that proposal.`,
    'under what a lawsuit asks for': (w, v, r) => `A lawsuit seeks an order. Under it, ${low(w)} will ${v} ${r}.`,
  }))('%s, and the item tells it with "%s": refused', (kind, way, line, told) => {
    expect(reasonOf(line, { itemText: itemOf(told) })).toBe('business_forecast');
  });
  it.each(rowsOf({
    'will': (w, v, r) => `${w} will ${v} ${r}.`,
    'the company said it will': (w, v, r) => `The company said ${low(w)} will ${v} ${r}.`,
    'the company said it would': (w, v, r) => `The company said ${low(w)} would ${v} ${r}.`,
    'the company said, behind it': (w, v, r) => `${w} will ${v} ${r}, the company said on Tuesday.`,
    'according to a filing': (w, v, r) => `${w} will ${v} ${r}, according to a regulatory filing.`,
    'state officials said': (w, v, r) => `${w} will ${v} ${r}, state officials said.`,
    'after talks with the union': (w, v, r) => `After talks with the union, ${low(w)} will ${v} ${r}.`,
    'sources said something else': (w, v, r) => `${w} will ${v} ${r}. Sources said sales fell.`,
    'and a doubt of something else beside it': (w, v, r) => `${w} will ${v} ${r}, and sales may fall. Analysts expect more job cuts.`,
    // those who may tell it
    'a spokesman said': (w, v, r) => `${w} will ${v} ${r}, a spokesman said.`,
    'the chief executive told Reuters': (w, v, r) => `${w} will ${v} ${r}, the chief executive told Reuters.`,
    'a notice filed with the state shows': (w, v, r) => `A notice filed with the state shows ${low(w)} will ${v} ${r}.`,
    'the governor\'s office said': (w, v, r) => `${w} will ${v} ${r}, the governor's office said.`,
    'citing weak demand': (w, v, r) => `${w} will ${v} ${r}, the company said, citing weak demand.`,
    'Reuters reported something else': (w, v, r) => `${w} will ${v} ${r}. Sales fell, Reuters reported.`,
  }))('%s, and the item tells it with "%s": kept', (kind, way, line, told) => {
    expect(judged(line, { itemText: itemOf(told) })).toEqual(kept(line));
  });
  it.each(SET.map(([kind, w, v, r]) => [kind, `${w} will ${v} ${r}, sources said.`, `${w} will ${v} ${r}, sources said.`]))('%s, told with its source: kept (%s)', (kind, line, told) => {
    expect(judged(line, { itemText: itemOf(told) })).toEqual(kept(line));
  });
  it.each(SET.flatMap(([kind, w, v, r]) => [
    ['another month', `${w} will ${v} ${r.replace('June', 'October')}.`],
    ['May for June', `${w} will ${v} ${r.replace('June', 'May')}.`],
    ['the year', `${w} will ${v} ${r} next year.`],
    ['a last word on it', `${w} will ${v} ${r} at last.`],
    ['how it is done, judged', `${w} will ${v} ${r} under pressure.`],
    ['what comes of it', `${w} will ${v} ${r} and hurt sales.`],
    ['what comes of it, behind a comma', `${w} will ${v} ${r}, hurting sales.`],
    ['an aim', `${w} will ${v} ${r} to win back buyers.`],
    ['what the business does beside it', `${w} will ${v} ${r} as orders collapse.`],
    ['a judgment behind it', `${w} will ${v} ${r}, a better deal than before.`],
  ].map(([added, line]) => [kind, added, line, `${w} will ${v} ${r}.`])))('%s, and the sentence adds %s: refused (%s)', (kind, added, line, told) => {
    expect(reasonOf(line, { itemText: itemOf(told) })).not.toBe('kept');
  });

  it.each([
    // times and numbers, as an item writes them
    ['Joan Petty will step down as chief executive in December.', 'kept', 'Corvane CEO Joan Petty will step down in Dec.'],
    ['Repairs will take eight weeks.', 'kept', 'Corvane said repairs will take 8 weeks.'],
    ['Repairs will take eight months.', 'business_forecast', 'Corvane said repairs will take eight weeks.'],
    ['Repairs will take at least eight weeks.', 'business_forecast', 'Corvane said repairs will take eight weeks.'],
    ['Corvane will close three plants in Ohio.', 'business_forecast', 'Corvane will close two plants in Ohio.'],
    ['Most owners will get a free repair.', 'business_forecast', 'Owners will get a free repair, Corvane said.'],
    ['Halden\'s project will create 150 jobs.', 'business_forecast', 'Corvane makes pumps. The project will create 150 jobs. Halden is a rival.'],
    ['The project will create 150 jobs.', 'kept', 'Corvane makes pumps. The project will create 150 jobs. Halden is a rival.'],
    // the same job in other words, and a word of the sentence's own
    ['Luis Ortega will take over as finance chief in June.', 'kept', 'Corvane said Chief Financial Officer Joan Petty will step down on June 30. Luis Ortega will succeed Petty.'],
    ['Joan Petty will become interim chief executive in June.', 'business_forecast', 'Joan Petty will become chief executive in June. Corvane makes pumps.'],
    ['Joan Petty will step down as chief executive in disgrace.', 'business_forecast', 'Joan Petty will step down as chief executive in June. Corvane makes pumps.'],
    ['The contract will expire in June without a buyer.', 'business_forecast', 'The contract will expire in June. Corvane makes pumps.'],
    ['Halden\'s Dunmore plant will close in May.', 'business_forecast', 'Corvane will close its Dunmore plant in May. Halden makes valves.'],
    ['Lenders will take over the stores and close half of them.', 'business_forecast', 'Lenders will take over the stores and close half of them. Corvane makes pumps.'],
    ['Corvane will show strength in Ohio.', 'business_forecast', 'Corvane will show strength in Ohio. It makes pumps.'],
    ['Customers will no longer pay for poor service.', 'business_forecast', 'Customers will no longer pay for poor service. Corvane makes pumps.'],
    // what an act is done to is what the item's own act is done to
    ['Corvane will cut 200 jobs.', 'kept', 'Corvane will cut 200 jobs and add a fee to costs. Bondholders may forgive $200 million of debt.'],
    ['Corvane will cut costs.', 'business_forecast', 'Corvane will cut 200 jobs and add a fee to costs. Bondholders may forgive $200 million of debt.'],
    ['Corvane will cut debt.', 'business_forecast', 'Corvane will cut 200 jobs and add a fee to costs. Bondholders may forgive $200 million of debt.'],
    ['Corvane will buy cement from other suppliers.', 'kept', 'Corvane will buy cement from other suppliers to meet orders.'],
    ['Corvane will buy its suppliers.', 'business_forecast', 'Corvane will buy cement from other suppliers to meet orders.'],
    ['Corvane will release its next valve in April.', 'business_forecast', 'Corvane will release its next farm pump in April. It makes a valve too.'],
    ['Corvane will start selling its heart drug Tornavil in April.', 'kept', 'Regulators approved Corvane\'s heart drug Tornavil. The company plans to start selling the drug in April.'],
    ['Corvane will close the plant.', 'kept', 'Corvane has a plant in Ohio. The company will close it in May.'],
    // a denial that stands before the act, and a thing the item names with no act done to it
    ['Corvane will reopen its store.', 'business_forecast', 'Corvane denied its store will be reopened.'],
    ['Corvane will reopen its store.', 'kept', 'Corvane said its store will be reopened.'],
    ['Corvane will sell the unit.', 'business_forecast', 'The unit will be sold only if a court agrees. Corvane makes pumps.'],
    ['The plant will close in May.', 'business_forecast', 'Corvane owns a plant in Dunmore. It will hire 40 people in May.'],
    ['The pump will move in May.', 'business_forecast', 'Corvane will launch a pump in May.'],
    // small words of the sentence's own, and what hangs on a term
    ['Repairs will take eight weeks even so.', 'business_forecast', 'Corvane said repairs will take eight weeks.'],
    ['The court will rule on the merger over there in March.', 'business_forecast', 'The court will rule on the merger in March. Corvane makes pumps.'],
    ['About 300 workers will lose their jobs in May at a loss.', 'business_forecast', 'About 300 workers will lose their jobs in May. Corvane makes pumps.'],
    ['Osborne holders will own 40% of a stronger company.', 'business_forecast', 'Osborne holders will own 40% of a stronger company. Corvane makes pumps.'],
    ['Osborne holders will own 40% of the new company.', 'kept', 'Osborne holders will own 40% of the new company. Corvane makes pumps.'],
    ['The new line will open the way to growth.', 'business_forecast', 'The new line will open the way to growth. Corvane makes pumps.'],
    // a time, a manner and an amount of the sentence's own, beside the company's own act
    ['Corvane will suspend its dividend for years.', 'business_forecast', 'Corvane will suspend its dividend starting next quarter.'],
    ['Corvane will suspend its dividend.', 'kept', 'Corvane will suspend its dividend starting next quarter.'],
    ['Corvane will move all production to Mexico.', 'business_forecast', 'Corvane will move production of two pumps to Mexico.'],
    ['Corvane will move production of two pumps to Mexico.', 'kept', 'Corvane will move production of two pumps to Mexico.'],
    ['Corvane will easily pay for the ships.', 'business_forecast', 'Corvane will pay for the ships with cash and bank loans.'],
    ['Corvane will temporarily close its Dunmore plant.', 'business_forecast', 'Corvane will close its Dunmore plant in May.'],
    ['Corvane will temporarily close its Dunmore plant.', 'kept', 'Corvane will temporarily close its Dunmore plant in May.'],
    ['Corvane will buy back up to $4 billion of its shares.', 'kept', 'Corvane approved a plan to buy back $4 billion of its shares.'],
    // a figure is no thing an act is done to, and a set term prints its own words
    ['Corvane will cut 40% of its menu.', 'business_forecast', 'Corvane will stop selling its breakfast menu and cut 40 jobs.'],
    ['Workers will receive their full pay.', 'business_forecast', 'Corvane sent about 2,000 workers home. They will receive most of their pay.'],
    ['Workers will receive most of their pay.', 'kept', 'Corvane sent about 2,000 workers home. They will receive most of their pay.'],
    ['The new hospital will have 220 beds.', 'kept', 'Corvane will build a 220-bed hospital outside Phoenix.'],
    // plain acts told with something between the verb and its thing, and two more ways to pay
    ['Corvane will buy Halden Mills.', 'kept', 'Halden Mills makes flour. Corvane makes pumps. It will buy, subject to approval, Halden Mills.'],
    ['Corvane will sell its valve unit to Halden.', 'kept', 'Corvane will sell to Halden its valve unit. Halden makes pipes.'],
    ['Corvane will sell its truck fleet to Halden.', 'business_forecast', 'Corvane will sell to Halden its valve unit. Halden makes pipes. Corvane has a truck fleet too.'],
    ['Corvane will record the charge in the fourth quarter.', 'kept', 'Corvane agreed to pay $60 million to settle the case. It will record the charge in the fourth quarter.'],
    ['Corvane will credit affected customers $25 on their next bills.', 'kept', 'Corvane will credit affected customers $25 on their next bills.'],
    ['Corvane will credit its success to luck.', 'business_forecast', 'Corvane will credit its success to luck. It makes pumps.'],
    ['Corvane will close its ailing Dunmore plant.', 'business_forecast', 'Corvane will close its Dunmore plant in May.'],
    // goods, not shares
    ['Unsold stock will be withdrawn in June.', 'kept', 'Unsold stock will be withdrawn in June. Corvane makes pumps.'],
    ['Halden shares will be withdrawn in June.', 'stock_forecast', 'Halden shares will be withdrawn in June. Corvane makes pumps.'],
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });
});

describe('3c. and only when a clause of the item tells it: that looks ahead, of the same one', () => {
  const on = (rows) => rows.flatMap(([line, items]) => items.map((item) => [line, item]));
  it.each(on([
    ['Holders will receive $40 a share.', ['The stock closed at $40 a share. Holders met in May.', 'Holders paid $40 a share for the stock in May.', 'Holders sold at $40 a share.', 'Corvane holders received $40 a share in an older deal.']],
    ['Osborne holders will own 40% of the new company.', ['Osborne holders met on Friday. The new company cut 40% of its staff.', 'Osborne holders own 40% of an older company.']],
    ['Owners will get a free repair.', ['Owners filed 40 complaints. A repair is costly.', 'Owners got a free repair in 2019.', 'Dealers sell a free repair kit to owners.']],
    ['Dealers will replace the valve for free.', ['Dealers sold the valve. Shipping was free.', 'Dealers replaced the valve for free in 2019.']],
    ['Repairs will take eight weeks.', ['Repairs began eight weeks ago.', 'Repairs took eight weeks in 2019.', 'The strike took eight weeks. Repairs are under way.']],
    ['The contract will expire in June.', ['Corvane signed the contract in June.', 'The contract is for pumps. The last one expired in June.', 'The lease expired in June. The contract runs on.']],
    ['The lease will end in June.', ['The lease began in June.', 'Corvane signed the lease in June. The year will end soon.']],
    ['The plant will employ 400 people.', ['The plant employs 400 people.', 'The plant employed 400 people in 2019.', 'A fire at the plant hurt people. Corvane has 400 trucks.', 'The store will employ 400 people. The plant is closed.']],
    ['The hospital will have 220 beds.', ['The hospital has 220 beds.', 'Corvane sold 220 beds to the hospital.']],
    ['Holders will vote on the deal in May.', ['Holders voted on the deal in May.', 'Holders met in May. The deal is done.', 'Corvane signed the deal in May. Holders sued.']],
    ['Lenders will take over the stores.', ['Lenders own the stores.', 'Lenders took over the stores in May.', 'Lenders lent it money. The stores are open.']],
    ['The shares will stop trading in June.', ['The shares fell in June.', 'The shares stopped trading in June.']],
    ['About 300 workers will lose their jobs.', ['About 300 workers met on Friday.', 'About 300 workers lost their jobs in 2019.', 'Corvane has 300 workers. Jobs are open.']],
    ['Homes will pay $6 more a month.', ['Homes paid $6 more a month last year.', 'Homes use pumps. A filter costs $6 a month.']],
    ['Joan Petty will step down in June.', ['Chief Executive Joan Petty met holders in June.', 'Chief Executive Joan Petty joined in June.', 'Finance chief Luis Ortega will step down in June. Chief Executive Joan Petty thanked the team.']],
    ['Luis Ortega will become chief executive.', ['Luis Ortega met the chief executive.', 'Luis Ortega became chief executive in 2019.', 'Chief Executive Joan Petty will retire. Luis Ortega runs the pump unit.']],
    ['The unit will be based in Tulsa.', ['The unit is based in Tulsa.', 'The unit was based in Tulsa until 2019.', 'Corvane has a unit in Tulsa.', 'The unit will be sold. Corvane is based in Tulsa.']],
    ['Corvane will be added to the index in June.', ['Corvane was added to the index in June.', 'Halden will be added to the index in June. Corvane is not in it.', 'The index rose in June.']],
    ['The plant will be closed in May.', ['The plant was closed in May.', 'The store will be closed in May. The plant is open.', 'The plant opened in May.']],
    ['The Dunmore plant will close in May.', ['The Dunmore plant opened in May.', 'The Dunmore plant closed in May.', 'Corvane will close its store in May. The Dunmore plant is open.', 'Corvane has a plant in Dunmore. Its store will close in May.']],
    ['The new pump will go on sale in June.', ['The new pump went on sale in June.', 'Corvane showed the new pump in June.', 'A new valve will go on sale in June. The new pump is old.']],
    ['The court will rule on the merger in March.', ['The court ruled on the merger in March.', 'Corvane plans the merger in March. The court is in Ohio.', 'The court will rule on the fine in March. The merger closed.', 'The court met in March on the merger.']],
    ['The agency will decide in June.', ['The agency decided in June.', 'The agency opened its case in June.']],
    ['Corvane will close its store in May.', ['Corvane closed its store in May.', 'Its Dunmore plant will be closed in May. Corvane has a store in Ohio too.', 'Corvane will close its plant in May. The store is open.', 'The store opened in May. Corvane will close its plant.']],
    ['Corvane will sell its valve unit.', ['Its truck fleet will be sold in May. Corvane has a valve unit.', 'Corvane sold its valve unit.', 'Halden will sell its valve unit.']],
    ['Corvane will cut 400 jobs.', ['Corvane cut 400 jobs.', 'Corvane will cut prices. It has 400 jobs open.', 'Corvane will add 400 jobs.']],
    ['Corvane will pay $40 million.', ['Corvane paid $40 million.', 'Halden will pay $40 million to Corvane.']],
  ]))('its words stand in the item and are never told: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane makes pumps in Ohio.` }).text).toBeNull();
  });
  it.each(on([
    ['Holders will receive $40 a share.', ['Halden agreed to buy Corvane for $40 a share in cash. Holders will receive the money in March.', 'Under the deal, holders will get $40 a share in cash.', 'Holders are to receive $40 in cash for each share they own.', 'Corvane holders are set to receive $40 a share.', 'Halden agreed to buy Corvane. Its holders will get $40 a share in cash.']],
    ['Osborne holders will own 40% of the new company.', ['Corvane agreed to merge with Osborne, whose holders will own 40% of the new company.', 'Under the terms, Osborne holders will own about 40% of the new company.']],
    ['Owners will get a free repair.', ['Dealers will repair the pumps for free. Owners will be told by mail.', 'Owners should stop using the pumps and call Corvane for a free repair.', 'Owners can get a free repair at any dealer.', 'Corvane will offer owners a free repair.']],
    ['Dealers will replace the valve for free.', ['Dealers will replace the valve at no cost.', 'Corvane said dealers will replace the faulty valve free of charge.']],
    ['Repairs will take eight weeks.', ['The company said repairs will take about eight weeks.', 'A fire shut the plant. Repairs will take 8 weeks.', 'The plant is shut for repairs, which will take eight weeks.']],
    ['The contract will expire in June.', ['The contract runs until June.', 'The contract expires in June.', 'The contract, which covers 900 workers, will expire in June.']],
    ['The plant will employ 400 people.', ['Corvane will build a plant in Tulsa that will employ 400 people.', 'The plant will create 400 jobs.', 'Corvane will build a plant in Tulsa, creating 400 jobs.', 'The company plans to build a plant in Tulsa and hire 400 people.', 'The plant, due to open in May, will employ about 400 people.']],
    ['The hospital will have 220 beds.', ['Corvane will build a 220-bed hospital in Phoenix.', 'The hospital will have 220 beds and open in May.', 'Corvane plans to build a hospital in Phoenix with 220 beds.']],
    ['Holders will vote on the deal in May.', ['The deal needs the approval of holders, who will vote in May.', 'Corvane agreed to sell itself. Holders will vote on the deal at a meeting in May.', 'Holders are due to vote on the deal in May.']],
    ['About 300 workers will lose their jobs.', ['Corvane will close its plant, and about 300 workers will lose their jobs.', 'Corvane will cut about 300 jobs.', 'Corvane plans to lay off about 300 workers.']],
    ['Joan Petty will step down in June.', ['Joan Petty, who has led Corvane since 2019, will step down as chief executive in June.', 'Corvane said Chief Executive Joan Petty is retiring in June.', 'Chief Executive Joan Petty plans to leave in June.']],
    ['Luis Ortega will become chief executive.', ['Corvane named Luis Ortega chief executive.', 'Corvane named Luis Ortega to succeed Joan Petty as chief executive.', 'Joan Petty will retire as chief executive. Luis Ortega will replace her.', 'The board picked Luis Ortega as its next chief executive.']],
    ['The unit will be based in Tulsa.', ['Corvane will base the unit in Tulsa.', 'The unit will have its headquarters in Tulsa.']],
    ['Corvane will be added to the index in June.', ['Corvane will join the index in June.', 'S&P said Corvane will be added to the index in June.']],
    ['The Dunmore plant will close in May.', ['Corvane will close its Dunmore plant in May.', 'Corvane plans to close its plant in Dunmore in May.', 'Corvane will close two plants in May: one in Dunmore and one in Tulsa.']],
    ['The new pump will go on sale in June.', ['Corvane will start selling the new pump in June.', 'Corvane will release the new pump in June.', 'Corvane showed a new pump. It will go on sale in June.', 'The new pump goes on sale in June.']],
    ['The court will rule on the merger in March.', ['The court is due to rule on the merger in March.', 'The court heard the case on the merger and will rule in March.', 'The merger is before the court. A ruling is due in March.', 'The court will decide in March on the merger.']],
    ['The agency will decide in June.', ['The agency is due to decide in June.', 'A decision by the agency is due in June.', 'The agency accepted the filing and will decide in June.']],
    ['Corvane will close its store in May.', ['Corvane said it would close its store in May.', 'Corvane will close its store in Tulsa. The store will shut in May.']],
    ['Corvane will sell its valve unit.', ['Corvane agreed to sell its valve unit.', 'Corvane will sell its valve unit to Halden for $90 million.', 'The company is selling its valve unit.']],
    ['Corvane will cut 400 jobs.', ['Corvane will lay off 400 workers.', 'Corvane will close its plant and cut 400 jobs.', 'Corvane said about 400 jobs will be cut.']],
    ['Corvane will pay $40 million.', ['Corvane agreed to pay $40 million to settle the case.', 'The company agreed to a settlement. It will pay $40 million.']],
  ]))('told in other words, kept: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane makes pumps in Ohio.` })).toEqual(kept(line));
  });
  it.each(on([
    ['Shareholders will vote on the deal in May.', ['Holders will vote on the deal in May.', 'Investors will vote on the deal at a meeting in May.', 'A vote of holders on the deal is planned for May.']],
    ['Holders will receive $40 a share.', ['Stockholders will get $40 a share in cash.', 'The deal gives holders $40 a share in cash.', 'The deal calls for holders to receive $40 a share.', 'Halden will buy Corvane for $40 a share.']],
    ['Osborne shareholders will own 40% of the combined company.', ['Osborne holders will own 40% of the new company.', 'Osborne investors will hold 40% of the merged company.']],
    ['Customers will get a refund.', ['Owners will get a refund.', 'Corvane will give buyers a refund.', 'Corvane will refund customers.']],
    ['Lenders will take over the stores.', ['Creditors will take over the stores.']],
    ['The factory will employ 400 people.', ['The plant will employ 400 people.', 'Corvane will build a plant with 400 workers in Tulsa.']],
    ['The work will take two years.', ['The project is due to take two years.', 'Construction will take two years.', 'Building the plant will take two years.']],
    ['The agreement will expire in June.', ['The contract will expire in June.', 'The deal with the union runs out in June.', 'The labor contract runs through June.']],
    ['Households will pay $6 more a month.', ['Homes will pay $6 more a month.', 'Customers will pay $6 more a month.', 'The average home will pay $6 a month more.']],
    ['The new company will be based in Tulsa.', ['The combined company will be based in Tulsa.', 'The new company will have its headquarters in Tulsa.']],
    ['Corvane will join the index in June.', ['S&P will add Corvane to the index in June.', 'Corvane joins the index in June.', 'S&P adds Corvane to the index in June.']],
    ['The judge will rule on the merger in March.', ['A federal judge will rule on the merger in March.', 'The court set a March date for its ruling on the merger.']],
    ['The FDA will decide on the drug in June.', ['A decision on the drug is due in June from the FDA.', 'The agency will decide on the drug in June.', 'The FDA has until June to decide on the drug.']],
    ['The court will hear the case in March.', ['The court set a March hearing in the case.', 'A hearing in the case is set for March.']],
    ['Joan Petty will step down in June.', ['Joan Petty, chief executive, resigned effective in June.', 'Joan Petty retires as chief executive in June.']],
    ['Luis Ortega will take over in June.', ['Luis Ortega was named chief executive, effective in June.', 'Luis Ortega starts as chief executive in June.']],
    ['The new pump will ship in June.', ['Corvane said its new pump ships in June.', 'Corvane will start shipping the new pump in June.']],
    ['Corvane will close its store in May.', ['The Corvane store in Tulsa closes in May.', 'If orders were the reason, no one said so: Corvane will close its store in May.']],
  ]))('told of the same one by another word, kept: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane makes pumps in Ohio.` })).toEqual(kept(line));
  });
  it.each(on([
    ['Holders will receive $40 a share.', ['The deal gives lenders $40 million. Holders met in May.']],
    ['The contract will expire in June.', ['The union called for the contract to expire in June.']],
    ['Corvane will open its store in May.', ['The Corvane store in Tulsa closes in May.']],
    ['Corvane will close its store in May.', ['Speculation is rife: Corvane will close its store in May.', 'The Corvane store in Tulsa opens in May.']],
  ]))('and that word alone prints nothing: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane makes pumps in Ohio.` }).text).toBeNull();
  });
  it.each(on([
    ['Corvane will cut thousands of jobs.', ['Corvane will cut 200 jobs at its Dunmore plant.']],
    ['Corvane will cut hundreds of jobs.', ['Corvane will cut 200 jobs at its Dunmore plant.']],
    ['Corvane will close half of its stores.', ['Corvane will close 45 stores.']],
    ['Corvane will close one in two stores.', ['Corvane will close 45 stores by June, about one in ten.']],
    ['Corvane will build a second plant in Reno.', ['Corvane will build a second line at its Reno plant.', 'Corvane will build a second line in its plant in Reno.', 'Corvane will build a road to its second plant in Reno.']],
    ['Corvane will open a plant near Reno.', ['Corvane will open a store near its Reno plant.', 'Corvane will open a store next to its plant near Reno.']],
    ['Corvane will stop selling two older pumps.', ['Corvane will stop selling two older models of its heaters.']],
  ]))('another number, or done to another thing: refused: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane has workers in Ohio.` }).text).toBeNull();
  });
  it.each(on([
    ['Corvane will cut thousands of jobs.', ['Corvane said it will cut thousands of jobs.']],
    ['Corvane will close half of its stores.', ['Corvane will close half of its 90 stores by June.']],
    ['Corvane will build a second plant in Reno.', ['Corvane said it will build a second plant in Reno, Nevada.', 'Corvane will build its second plant in Reno.']],
    ['Corvane will stop selling two older pumps.', ['Corvane will stop selling two older models of its pumps.', 'Corvane makes pumps. It will stop selling two older models.']],
    ['Holders will receive $5 a share.', ['Corvane agreed to be bought. Holders get $5 a share.', 'Holders receive $5 a share under the deal.']],
    ['The plant will create 400 jobs.', ['Corvane will build a $90 million plant that means 400 jobs.']],
    ['Buyers will get a full refund.', ['Buyers get a full refund.', 'Corvane recalled 9,000 pumps. Buyers will get a full refund.']],
    ['The FDA will decide in March.', ['A decision from the FDA is expected in March.']],
  ]))('the same number, the same thing: kept: %s on: %s', (line, item) => {
    expect(judged(line, { itemText: `${item} Corvane has workers in Ohio.` })).toEqual(kept(line));
  });
});

describe('3d. a figure of speech or a judgment is no fact, though the item prints it', () => {
  it.each([
    'The cut backfired.', 'Its plan needs a rethink.', 'Corvane\'s plan deserves a look.', 'The merger smacks of panic.', 'The move raises eyebrows.', 'The purchase paid off.', 'The recall sends a clear message.', 'The closure speaks volumes.',
    'Corvane stands on shaky ground.', 'Corvane teeters on the edge.', 'Corvane has the market cornered.', 'Corvane has a serious trust problem.', 'The delay cost the company the race.',
    'The pump unit is the crown jewel.', 'The valve unit is a cash cow.', 'The new line is a gold mine for Corvane.', 'The fire is a non-event for Corvane.', 'The ruling is a game changer for Corvane.', 'The recall is a wake-up call for Corvane.',
    'Corvane will present blockbuster results in June.', 'Corvane will buy steel at ruinous prices.', 'Corvane will sell the unit at a fire-sale price.', 'Corvane will use the cash to crush its rivals.', 'Corvane will cut prices, crushing its rivals.', 'Corvane will cut prices to dominate its trade.', 'Corvane will buy.', 'Corvane will trim.',
    'Osborne holders will receive 0.4 share of Halden, a better offer.', 'Corvane will close its Dunmore plant in May, a good time to do it.', 'Corvane bid $40 a share, a fair price.', 'Corvane bid $40 a share, a very good price for the unit.', 'Corvane closed its Dunmore plant, one of its worst decisions.', 'Corvane bid $40 a share, a poor use of its cash.',
    'The case is weak.', 'The case looks strong.', 'Corvane\'s plan still holds up.', 'The merger fell flat.', 'Corvane has pricing power.', 'Corvane has hit the jackpot.', 'Corvane smells success.', 'Corvane has bet the company on the new line.', 'Corvane snatched the unit from Halden.',
    'The find transforms Corvane.', 'The deal reshapes its future.', 'The halt hands buyers to rivals.', 'Closing the stores gives away sales to rivals.',
  ])('refused: %s', (line) => {
    expect(reasonOf(line)).not.toBe('kept');
  });
  it.each([
    'The deal needs approval from regulators.', 'The merger needs a vote of holders.', 'The sale raises $300 million for Corvane.', 'The move cuts 90 jobs.', 'The strike cost Corvane $40 million.', 'The fire cost the company its biggest customer.', 'The ruling cost Corvane its license in Ohio.',
    'Corvane has the largest plant in Ohio.', 'Corvane has the unit up for sale.', 'Corvane sold its gold mine in Nevada.', 'Corvane will present full results in June.', 'Corvane will buy steel at market prices.', 'Corvane will use the cash to repay debt.', 'Corvane will cut prices to win back customers.', 'Corvane plans to sell its valve unit.',
    'Corvane will spend $2 billion to bury power lines.', 'Corvane will open 40 corner stores in Ohio.', 'Corvane sells crushed stone to the market in Ohio.', 'Corvane overtook Halden as the largest pump maker in Ohio.', 'Corvane said its drug, a blockbuster with $2 billion in sales, lost its patent.',
    'Corvane will close its Dunmore plant in May, a year early.', 'Corvane bid $40 a share, a higher offer than Halden\'s.', 'Corvane closed its Dunmore plant, one of its oldest.', 'Corvane offers a new pump, a cheaper version of its largest one.', 'Corvane will pay back $40 a pump, a full refund.',
    'A judge called the case weak.', 'Corvane won the case.', 'Corvane works with Halden on the new line.', 'Corvane won the contract from Halden.', 'Corvane transformed an old mill in Ohio into a plant.', 'Corvane was fined for poorly kept records.', 'Corvane has a power plant in Ohio.', 'Corvane gave the contract to a rival.',
  ])('kept beside them: %s', (line) => {
    expect(judged(line)).toEqual(kept(line));
  });
});

describe('3e. words an item may mean as they stand: a figure of speech where the item does not hold them', () => {
  it.each([
    ['Owners had no hot water for a week.', 'Corvane recalled heaters that gave no hot water for a week.', 'Corvane is in hot water over the recall.'],
    ['The part sits under the back seat.', 'Corvane recalled a part for cars. It sits under the back seat.', 'Corvane has taken a back seat to Halden.'],
    ['Corvane closed its Ohio plant after rough waters hit the port.', 'Corvane closed its Ohio plant for a week: rough waters hit the port.', 'Corvane is in rough waters.'],
    ['The glue can hold a new roller coaster.', 'Corvane sold glue that can hold a new roller coaster.', 'The year was a roller coaster for Corvane.'],
    ['Corvane bought a gold mine in Nevada.', 'Corvane bought a gold mine in Nevada for $90 million.', 'The new line is its own gold mine.'],
    ['Corvane sells toy dinosaurs.', 'Corvane sells toy dinosaurs and trucks.', 'Corvane is a dinosaur.'],
    ['A bellwether trial over the pumps opened in Ohio.', 'A trial over the pumps opened in Ohio, one of the first of 400 cases.', 'Corvane is a bellwether for farms.'],
    ['The union wants hot water in the kitchen.', 'The union wants hot water in the kitchen at the Ohio plant.', 'The board threw the kitchen sink at the problem.'],
    ['Corvane makes a fifth wheel trailer.', 'Corvane makes a fifth-wheel trailer in Iowa.', 'Corvane is a fifth wheel at the talks.'],
    ['Corvane added money to its rainy day fund.', 'Corvane added $20 million to its rainy day fund.', 'Corvane has saved for a rainy day.'],
    ['Corvane opened a fast lane at its stores.', 'Corvane opened a fast lane for returns at its stores.', 'Corvane is in the fast lane.'],
    ['Corvane will expand its fiber backbone to 40 cities.', 'Corvane will expand its fiber backbone to 40 cities by June.', 'The pump line is the backbone of Corvane.'],
    ['Corvane drew blood from 200 donors.', 'Corvane drew blood from 200 donors for the test.', 'Halden drew blood in the price fight.'],
    ['Corvane recalled the deck chairs.', 'Corvane recalled the deck chairs it sold in May.', 'The cuts are deck chairs on a ship.'],
    ['Corvane will release a drama in May.', 'Corvane will release a drama in May and a comedy in June.', 'The board fight is a drama.'],
    ['Corvane sold its minor league team.', 'Corvane sold its minor leagues team in Ohio.', 'Halden plays in the minor leagues.'],
    ['The union cried foul over the pay plan.', 'The union cried foul over the pay plan in May.', 'Owners cried foul.'],
    ['Corvane brews a small beer for the summer.', 'Corvane brews a small beer for the summer months.', 'The cuts are small beer.'],
  ])('%s', (plain, item, figure) => {
    expect(judged(plain, { itemText: `${item} Corvane makes pumps in Ohio.` })).toEqual(kept(plain));
    expect(reasonOf(figure, { itemText: 'Corvane makes pumps in Ohio. Sales fell in the quarter.' })).toBe('value_word');
  });
  it('a thing of everyday life by another word than the item\'s is no figure of speech', () => {
    for (const [plain, item] of [
      ['Corvane recalled 9,000 pairs of shoes.', 'Corvane recalled 9,000 pairs of sneakers.'],
      ['Corvane\'s eye drops were cleared for sale.', 'The FDA cleared an ophthalmic solution made by Corvane for sale.'],
      ['The beer maker cut 200 jobs.', 'Corvane, a brewer, cut 200 jobs in Ohio.'],
      ['A fire hit a Corvane chicken plant.', 'A blaze broke out at a Corvane poultry plant.'],
      ['A Corvane train went off the rails in Ohio.', 'A Corvane train derailed in Ohio.'],
      ['A Corvane ship ran aground off Florida.', 'A Corvane freighter grounded off Florida.'],
      ['Corvane\'s drug beat chemotherapy in a trial of 640 cancer patients.', 'A trial of 640 oncology patients found the drug of Corvane worked better than chemotherapy.'],
    ]) expect(judged(plain, { itemText: item }), plain).toEqual(kept(plain));
  });
});

describe('3f. the act is the item\'s own: its thing, its place, its party, and an end only where the item tells one', () => {
  const DUNMORE = 'Corvane said it will close its Dunmore plant in May. Its Salem plant will stay open.';
  const LINES = 'Corvane said it will end its pump line in May. Its valve line made a profit. Its plant in Salem has 40 workers.';
  const IDLE = 'Corvane will idle its sofa plant in Ohio for two weeks. About 400 workers will be furloughed.';
  it.each([
    // another place, another kind, another party: the item holds the word, and not for this act
    ['Corvane will close its plant in Dunmore.', 'kept', DUNMORE], ['Corvane will close its Salem plant.', 'business_forecast', DUNMORE], ['Corvane will close its plant in Salem.', 'business_forecast', DUNMORE], ['The Salem plant will close in May.', 'business_forecast', DUNMORE],
    ['Corvane will end its pump line in May.', 'kept', LINES], ['Corvane will end its valve line in May.', 'business_forecast', LINES], ['Corvane will end its pump line in Salem.', 'business_forecast', LINES],
    ['Corvane will sell its pump unit to Halden.', 'kept', 'Corvane agreed to sell its pump unit to Halden. Orrin had bid for it too.'], ['Corvane will sell its pump unit to Orrin.', 'business_forecast', 'Corvane agreed to sell its pump unit to Halden. Orrin had bid for it too.'],
    // a place the item does not name, by any of its names
    ['Corvane will close its Texas plant.', 'business_forecast', DUNMORE], ['Corvane will build a German plant.', 'kept', 'Corvane will build a plant in Germany.'],
    ['Corvane will close its Dunmore plant in Texas.', 'business_forecast', DUNMORE],
    // a comma in a place, a list or an aside ends nothing, and one before another act or clause does
    ...['its Ohio plant', 'its plant in Lima', 'its plant in Ohio'].map((thing) => [`Corvane will close ${thing}.`, 'kept', 'Corvane will close its plant in Lima, Ohio.']),
    ...['stores in Denver', 'a Denver store', 'stores in Austin'].map((thing) => [`Corvane will open ${thing}.`, 'kept', 'Corvane will open stores in Boston, Denver and Austin.']),
    ['Corvane will close its Akron plant.', 'kept', 'Corvane will close its Lima, Dayton and Akron plants.'], ['Corvane will sell the Orion brand.', 'kept', 'Corvane will sell its Vega, Orion and Lyra brands to Halden.'], ['Corvane will launch the drug in Japan.', 'kept', 'Corvane will launch Vega, its new drug, in Japan.'],
    ['Corvane will build an Arizona plant.', 'kept', 'Corvane will build a plant in Chandler, Ariz.'], ['Corvane will build a plant in Utah.', 'business_forecast', 'Corvane will build a plant in Chandler, Ariz. It has a plant in Utah.'],
    ...[', leaving its Salem plant as its only site', ', which will move its Salem plant to nights', ', and its Salem plant will stay open', ', but the Salem plant is to stay open', ', with the work going to its Salem plant', ', the mayor of Salem said'].map((end) => ['Corvane will close its Salem plant.', 'business_forecast', `Corvane will close its Dunmore plant${end}.`]),
    // an expectation is no plan: it passes as the company's own word, and not as a plain "will"
    ...['Corvane expects to sell 2 million pumps next year.', 'Corvane said it expects to sell 2 million pumps next year.'].flatMap((itemText) => [['Corvane expects to sell 2 million pumps next year.', 'kept', itemText], ['Corvane will sell 2 million pumps next year.', 'business_forecast', itemText]]),
    ['Corvane will cut costs by 15%.', 'business_forecast', 'Corvane will close two plants. It expects the move to cut costs by 15%.'], ['Corvane will close two plants.', 'kept', 'Corvane will close two plants. It expects the move to cut costs by 15%.'], ['Corvane will close two plants.', 'kept', 'As expected, Corvane will close two plants.'],
    // the shares a company buys back are what the act is done to, and "back" beside them is no "backs the stock"
    ...['buy back its shares', 'buy back the shares', 'buy back shares'].flatMap((act) => [[`Corvane will ${act}.`, 'kept', `Corvane will ${act} next year.`], [`Corvane will ${act}.`, 'business_forecast', 'Corvane makes pumps in Ohio.']]), ['Dealers back the shares.', 'advice', 'Dealers back the shares.'],
    ['Corvane will harvest the fish early.', 'kept', 'Corvane will harvest the fish early.'], ['Corvane will harvest the fish early.', 'business_forecast', 'Corvane raises fish in Ohio.'],
    // the only place an item names is the place of what it tells; a capital at the start of the sentence makes no name
    ['Corvane is drilling two more wells off Namibia next year.', 'kept', 'Corvane found oil off the coast of Namibia. It will drill two more wells next year.'],
    ['Production will move to Ohio in June.', 'kept', 'Corvane will close its Dunmore plant in May and open a plant in Texas in 2028. Corvane will move production to Ohio in June.'],
    // a stop for a time is no end, and an end is no stop for a time
    ['Corvane will idle its sofa plant for two weeks.', 'kept', IDLE], ['Corvane will close its sofa plant for two weeks.', 'kept', IDLE], ['Corvane will close its sofa plant.', 'business_forecast', IDLE], ['The sofa plant will close in May.', 'business_forecast', IDLE],
    ['Corvane will idle its Dunmore plant.', 'business_forecast', DUNMORE],
    // an act the item tells behind another one: by its "-ing", and across a figure's point
    ['Corvane will cut 650 jobs.', 'kept', 'Corvane will close its Dunmore plant in May, cutting 650 jobs.'],
    // someone else's act, with a name or with none
    ...['A rival is cutting', 'Its rival will cut', 'The union will cut', 'Dealers will cut', 'Another pump maker will cut', 'The town plans to cut', 'A supplier said it will cut', 'Halden will cut'].map((act) => ['Corvane will cut 650 jobs.', 'business_forecast', `Corvane closed its Dunmore plant. ${act} 650 jobs.`]),
    ...['It will cut', 'It said it will cut', 'The pump maker will cut', 'The closing will cut', 'The deal with a supplier will cut', 'After talks with a union it will cut'].map((act) => ['Corvane will cut 650 jobs.', 'kept', `Corvane closed its Dunmore plant. ${act} 650 jobs.`]),
    ['Corvane will use the cash to repay debt.', 'kept', 'Corvane will sell its towers to a fund for $1.8 billion and use the cash to repay debt.'],
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });
  // the small word of a verb may stand behind what the act is done to, in the item or in the sentence
  const PAIRS = {
    off: ['lay 200 workers', 'spin the snack unit', 'sell the chip unit', 'split the chip unit', 'write the old plant', 'pay the loan', 'call the merger', 'put the launch'], out: ['phase the chip line', 'roll a new pump', 'carve the chip unit'],
    down: ['shut the Dunmore plant', 'close the Dunmore plant', 'wind the unit', 'pay the loan', 'write the old plant', 'scale the project'], back: ['pay the loan', 'buy the bonds', 'lease the warehouses', 'bring the old pump', 'scale the project', 'cut the payroll', 'push the launch'],
    up: ['ramp production', 'step production', 'scale production', 'set a new unit', 'break the snack unit', 'split the snack unit', 'clean the old site'], over: ['take the Ohio line', 'hand the site', 'turn the site'],
  };
  it.each(Object.entries(PAIRS).flatMap(([small, acts]) => acts.map((act) => [act.replace(' ', ` ${small} `), `${act} ${small}`])))('"will %s" and "will %s" are one act', (beside, apart) => {
    for (const [line, itemText] of [[beside, beside], [apart, apart], [beside, apart], [apart, beside]].map((two) => two.map((act) => `Corvane will ${act} in May.`))) expect(judged(line, { itemText }), `${line} on: ${itemText}`).toEqual(kept(line));
    for (const act of [beside, apart]) expect(reasonOf(`Corvane will ${act} in May.`, { itemText: 'Corvane makes pumps in Ohio. It has 200 workers.' })).toBe('business_forecast');
  });
  it('a name in full and by its first letters is one name', () => {
    for (const [line, itemText, wanted] of [
      ['Corvane will ask the FDA for approval.', 'Corvane will ask the Food and Drug Administration for approval.', 'kept'], ['Corvane will ask the Food and Drug Administration for approval.', 'Corvane will ask the FDA for approval.', 'kept'],
      ['Corvane will ask the FDA for approval.', 'Corvane will ask the Food and Drug Administration (FDA) for approval.', 'kept'], ['Corvane will ask the FTC for approval.', 'Corvane will ask the Food and Drug Administration for approval.', 'business_forecast'],
      ['The FDA will rule on the pump in March.', 'The Food and Drug Administration will rule on the pump in March.', 'kept'], ['The DOJ will decide on the merger in March.', 'The Department of Justice will decide on the merger in March.', 'kept'],
      ['The FDA turned the pump down, and it will send more data by June.', 'The Food and Drug Administration turned down the pump. Corvane said it will send more data by June.', 'kept'], ['Halden bought a mill, and it will send more data by June.', 'Halden bought a mill. Corvane said it will send more data by June.', 'business_forecast'],
    ]) expect(reasonOf(line, { itemText }), `${line} on: ${itemText}`).toBe(wanted);
  });
  it('"sell 30 warehouses and lease them back" tells a lease back', () => {
    const itemText = 'Corvane agreed to sell 30 warehouses to a pension fund for $700 million and lease them back for 15 years.';
    for (const [line, wanted] of [['Corvane will lease the warehouses back for 15 years.', 'kept'], ['Corvane will lease back the warehouses for 15 years.', 'kept'], ['Corvane will win the market back.', 'business_forecast']]) expect(reasonOf(line, { itemText }), line).toBe(wanted);
  });
  it('a word that is a noun behind the company\'s name is no verb of its', () => {
    for (const line of ['Corvane founder Ana Ruiz stepped down.', 'The company founder Ana Ruiz stepped down.', 'Corvane nurses voted to join a union.', 'Its union nurses filed a grievance.', 'Corvane clawed back $5 million in bonuses.', 'Corvane nails were recalled.', 'Corvane trails were closed after a storm.', 'A Corvane ship drifted for two days.']) expect(judged(line), line).toEqual(kept(line));
    for (const line of ['Corvane nailed the quarter.', 'Corvane trails its rivals.', 'Corvane stumbled through the quarter.']) expect(reasonOf(line), line).toBe('value_word');
  });
  it('one who only writes, counts or talks tells nothing that is set', () => {
    const line = 'Corvane will close its Dunmore plant.';
    for (const who of ['the columnist', 'the consultancy', 'the tracker', 'the nonprofit', 'the weekly', 'the pollster', 'a researcher', 'a professor', 'a former manager', 'sources']) for (const itemText of [`Corvane will close its Dunmore plant, ${who} said.`, `${who[0].toUpperCase()}${who.slice(1)} said Corvane will close its Dunmore plant.`]) expect(reasonOf(line, { itemText }), itemText).toBe('business_forecast');
    for (const who of ['the company', 'the pump maker', 'its chief executive', 'state officials', 'the board']) for (const itemText of [`Corvane will close its Dunmore plant, ${who} said.`, `${who[0].toUpperCase()}${who.slice(1)} said Corvane will close its Dunmore plant.`]) expect(judged(line, { itemText }), itemText).toEqual(kept(line));
  });
});

describe('3g. an order to trade by any verb, and an act wherever its item tells it', () => {
  const BF = 'business_forecast'; const PUMPS = 'Corvane makes pumps in Ohio.';
  const on = (line, wanted, ...items) => items.map((itemText) => [line, wanted, itemText]);
  const ORDERS = ['Buy back the stock now.', 'Buy back the shares.', 'Now buy back the shares.', 'Buy back Corvane now.', 'Buy back into the stock now.', 'Buy back the dip.', 'Sell off the stock now.', 'Hold onto the shares.', 'Resell the stock.', 'Shed the shares.', 'So part with the stock before it runs.', 'Time to get back into the shares.', 'Better to let go of the stock.', 'Do hang onto the shares.', 'Let\'s get back into the stock.', 'After the drop, wade into the shares.', 'The dip is over, so pile back into the stock.', 'Get out of the shares, analysts said.', 'Analysts said to shy away from the stock.', 'Clients were told to offload the shares.', 'It pays to hang onto the shares.', 'There is no need to part with the stock.', 'Don\'t swap out of the shares.', 'Put more money in the stock.'];
  const NO_ORDERS = ['Exit costs were $3 million.', 'Hold times fell.', 'Cover prices rose 4%.', 'Trade slowed in May.', 'Demand outpaces supply.', 'Repair shops get parts in May.', 'Trade groups and Corvane backed the rule.', 'Work on the plant went on.', 'Crews put out the fire.', 'Buy one, get one free offers ended in May.', 'Corvane\'s shares remain in the S&P 500.', 'Corvane told clients to stop using the pumps.', 'The ruling covers 400 workers.', 'Corvane got out of the lease.', 'Corvane backed out of the merger.', 'It sold off the unit.', 'Corvane will close the plant or sell it.',
    'Hold times vary by site.', 'Exit fees remain in place.', 'Trade groups oppose the rule.', 'Call centers say the rule is late.', 'Cover prices go up in the spring.', 'Pump prices differ from state to state.', 'Hedge funds bought the stock.', 'Hedge funds oppose the rule.'];
  it.each(ORDERS)('an order: %s', (line) => {
    expect(reasonOf(line, { itemText: PUMPS })).toBe('advice');
    expect(reasonOf(line, { itemText: `${line} ${PUMPS}` })).toBe('advice');
  });
  it.each(NO_ORDERS)('no order: %s', (line) => {
    expect(judged(line, { itemText: `${line} ${PUMPS}` })).toEqual(kept(line));
  });
  const ACTS = [
    // a time in an aside is told of the plant, not of the act
    ...on('Corvane will close its Lima plant.', 'kept', 'Corvane will close its Lima plant, temporarily idled since May.', 'Corvane will close its Lima plant, shut for two weeks in June.'), ...on('Corvane will scrap the fee.', 'kept', 'Corvane will scrap the fee, charged for six months.'), ...on('Corvane will leave Russia.', 'kept', 'Corvane will leave Russia, its market for a few months.'),
    ...on('Corvane will close its Lima plant.', BF, 'Corvane will close its Lima plant, for two weeks.', 'Corvane will close its Lima plant, but only temporarily.', 'Corvane will close its Lima plant until further notice.'),
    // a name that ends in "-ing" is no next act
    ...on('Corvane will close its Wyoming plant.', 'kept', 'Corvane will close its plant in Casper, Wyoming.'), ...on('Corvane will open a Leeds store.', 'kept', 'Corvane will open stores in Boston, Reading and Leeds.'), ...on('Corvane will sell its Lyra brand.', 'kept', 'Corvane will sell its Vega, Sterling and Lyra brands.'), ...on('Corvane will close its Akron plant.', 'kept', 'Corvane will close its plants in Lima, Lansing and Akron.'),
    // a hope, a guess or an outlook of the company's prints no plain "will"
    ...on('Corvane will raise its prices by 5%.', BF, ...['estimates it will', 'projects that it will', 'anticipates it will', 'is confident it will', 'is on track to', 'is on course to', 'reckons it will', 'is certain it will', 'is betting it will', 'is ready to', 'said its goal is to', 'hopes to', 'may', 'is looking to', 'has yet to decide whether to'].map((x) => `Corvane ${x} raise its prices by 5%.`)),
    ...on('Corvane will raise its prices by 5%.', 'kept', ...['will', 'said it will', 'plans to', 'is set to', 'agreed to', 'has decided to', 'intends to', 'is preparing to', 'told dealers it will'].map((x) => `Corvane ${x} raise its prices by 5%.`)),
    // and a count of what it will sell is a forecast of sales, whatever the item calls it
    ...on('Corvane will sell 2 million pumps this year.', BF, 'Corvane plans to sell 2 million pumps this year.', 'Corvane will sell 2 million pumps this year.'), ...on('Corvane will sell 40,000 pumps this year.', BF, 'Corvane is set to sell 40,000 pumps this year.'), ...on('Corvane will sell 3,500 towers to a fund.', 'kept', 'Corvane will sell 3,500 towers to a fund.'), ...on('Corvane said it will sell 2 million pumps this year.', 'kept', 'Corvane said it will sell 2 million pumps this year.'),
    // behind an "and" it is whoever does the first act, and no one the first is done to
    ...on('Corvane will close its Lima plant.', 'kept', 'It will buy Orbit for $2 billion and will close its Lima plant.', 'It will pay Norlund a $40 million milestone and will close its Lima plant.', 'It will use Halden software and will close its Lima plant.', 'It will open stores in Austin, Denver and Nashville, and it will close its Lima plant.'),
    // each act of a list, two of one kind as well, however far behind its "will"
    ...['spin off its parts unit', 'sell its valve unit to Halden', 'lay off 120 workers at its Lima mill', 'close its timeshare business'].map((act) => [`Corvane will ${act}.`, 'kept', 'Corvane will spin off its parts unit, sell its valve unit to Halden for $90 million, rebrand the hotels under its own name over two years, open new stores in Austin, Denver and Nashville, lay off 120 workers at its Lima mill and close its timeshare business.']),
    ...on('Corvane will sell its valve unit to Orrin.', BF, 'Corvane will sell its valve unit to Halden for $90 million, and recall 40,000 pumps made by Orrin.'),
    // an "it" behind another company's sentence is that one, and behind a sentence of no one's the plan's company
    ...on('Corvane will open a plant in Cork.', BF, `${PUMPS} Orrin said it will cut 200 jobs. It will also open a plant in Cork.`, `${PUMPS} Orrin plans to buy back $100 million of its shares. It will also open a plant in Cork.`, `${PUMPS} Orrin is set to open a plant in Cork.`, `${PUMPS} Orrin plans to hire 300 people, and it will open a plant in Cork.`),
    ...on('Corvane will open a plant in Cork.', 'kept', `${PUMPS} Work will begin next summer. It will open a plant in Cork.`, `${PUMPS} State officials approved the plan last week. It will open a plant in Cork.`, `${PUMPS} Ohio granted it $2 million. It will open a plant in Cork.`, `${PUMPS} Chief Executive Ana Ruiz spoke to workers. It will open a plant in Cork.`),
    // "The pump will ship in May" is an act told of its thing, "looking to ship 400 pumps" is none
    ...on('Corvane will ship the pump in May.', 'kept', 'Corvane showed a new pump. The pump will ship in May.'), ...on('Corvane will ship 400 pumps.', BF, 'Corvane is looking to ship 400 pumps.'),
    ...on('Corvane will ship the pump this summer.', 'kept', 'Corvane showed a new pump. The pump will ship this summer.'), ...on('Corvane will ship the pump in May.', BF, 'Corvane showed a new pump. The pump will ship as early as May.'),
    // a word of hope beside the thing is no hope of the company's
    ...on('The plant will open in May.', 'kept', 'Corvane built a plant in Ohio. The long-anticipated plant will open in May.'),
    // what is acted on stands near the act, and not only somewhere in the item
    ...on('Corvane will ship valves.', BF, `Corvane will ship 400 pumps to Ohio in May. The pumps were ordered by farms in the spring, after a wet winter that kept crews out of the fields for weeks and left many of the older machines beyond repair, by the count of the state farm office, which keeps a list of them. Halden makes valves.`),
    ...on('Corvane will buy a truck fleet.', 'kept', 'Corvane will buy cement from Halden and a truck fleet.'), ...on('Corvane will build a warehouse.', 'kept', 'Corvane will build a plant for its pumps and a warehouse.'), ...on('Corvane will cut a third of its jobs.', BF, 'Corvane will cut jobs in Ohio. It has 900 jobs.'),
    ...on('Halden\'s plant will close in May.', BF, 'Corvane will close its plant in May, two weeks after Halden\'s plant in Ohio.'), ...on('Halden\'s Dunmore plant will close in May.', BF, 'Corvane will close its Dunmore plant in May, and Halden\'s workers will move.'), ...on('Relief will come out in May.', BF, 'Corvane will launch relief pumps in May.'),
    ...on('Corvane plans 300 more layoffs.', BF, 'Corvane may announce 300 more layoffs.'), ...on('Corvane plans 300 more layoffs.', 'kept', 'Corvane plans 300 more layoffs.'),
    ...on('The Dunmore plant will close in May.', BF, 'Corvane will close its Dunmore plant. A union said the Dunmore plant will close in May.'), ...on('The Dunmore plant will close.', BF, 'The Dunmore plant may close. Corvane said it will close a plant.'),
    ...on('Corvane will close its Dunmore plant.', BF, 'Local papers had it that Corvane will close its Dunmore plant.'), ...on('The Courier reported that Corvane will close its Dunmore plant.', 'kept', 'The Courier reported that Corvane will close its Dunmore plant.'),
  ];
  const SET = [
    ...on('Holders will vote on the merger in May.', BF, 'If a judge agrees, holders will vote on the merger in May.', 'Holders, analysts predict, will vote on the merger in May.'),
    ...on('The plant will employ 400 people.', BF, 'If the state pays, the plant will employ 400 people.', 'The plant, by one estimate, will employ 400 people.', 'The plant will employ 400 people, assuming the state pays.', 'The plant will employ 400 people only when the state pays.'),
    ...on('Ana Ruiz will step down in May.', BF, 'Ana Ruiz will step down as chief executive in May, depending on the merger.'), ...on('The FDA will rule on the use of the pump in March.', 'kept', 'The FDA will rule on the pump\'s use in March.'),
  ];
  it.each([...ACTS, ...SET])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });
  it.each([
    ['Dealers will replace it free of charge.', BF], ['Holders will vote in May against the merger.', BF], ['Holders will vote on the merger in May with their feet.', BF], ['Holders will vote at the meeting for the merger.', BF], ['Holders will vote on the merger and say no.', BF], ['The FDA will decide in March and spare Corvane.', BF],
    ['Corvane will start to earn money.', BF], ['Corvane will cut prices to outpace Halden.', BF], ['Corvane will build a plant to silence its critics.', BF], ['Corvane crushes stone for industry.', 'kept'], ['Corvane crushes rock in fields.', 'kept'],
  ])('%s -> %s, though the item prints it', (line, wanted) => {
    expect(reasonOf(line, { itemText: `${line} ${PUMPS}` })).toBe(wanted);
  });
  it('the small word of a verb may stand behind its object whatever follows', () => {
    const FOLLOWS = ['into a separate company', 'to cut costs', 'under a new plan', 'across its plants', 'worldwide', '12 months early', 'once a judge agrees', 'or sell it', 'via a listing', 'alongside a rival', 'over two years', 'despite a strike', 'gradually'];
    const wrong = [['spin', 'the snack unit', 'off'], ['lay', '200 workers', 'off'], ['phase', 'the chip line', 'out']].flatMap(([verb, thing, small]) => FOLLOWS.flatMap((then) => {
      const [apart, beside] = [`Corvane will ${verb} ${thing} ${small} ${then}.`, `Corvane will ${verb} ${small} ${thing} ${then}.`];
      return [[apart, apart], [apart, beside], [beside, apart], [beside, beside]].filter(([line, itemText]) => reasonOf(line, { itemText }) !== 'kept');
    }));
    expect(wrong).toEqual([]);
  });
});

describe('3h. a plain sentence in all its wordings, and a stock told in the words of the market', () => {
  const [BF, SF, PUMPS] = ['business_forecast', 'stock_forecast', 'Corvane makes pumps in Ohio.'];
  const own = (line) => reasonOf(line, { itemText: `${line} ${PUMPS}` });
  // the item prints the sentence word for word, so only what the sentence says can refuse it
  const HOW_MANY = ['300', 'more than 300', 'at least 300', 'fewer than 300', 'less than 1% of its', 'about 300', 'up to 300', 'nearly 300', '300 more', 'half of its', 'more than half of its', 'dozens of', 'as many as 300 of its'];
  const WHY = ['due to weak demand', 'due to lower demand', 'due to a fire', 'due to rising costs', 'because of the strike', 'amid weak demand', 'on weak demand', 'despite strong demand', 'after a poor harvest', 'as costs rise', 'to make room for a new line', 'to cut costs', 'under a deal with the state'];
  const WHEN = ['in May', 'as early as May', 'as soon as May', 'by late May', 'next year', 'before the end of the year', 'over two years', 'for good', 'starting in May', 'in the second half of the year'];
  it('an act is kept with any count, reason or time its item prints', () => {
    const lines = [...HOW_MANY.map((n) => `Corvane will cut ${n} jobs.`), ...WHY.flatMap((why) => [`Corvane will cut 300 jobs ${why}.`, `Corvane is closing a plant ${why}.`, `Corvane closed a plant ${why}.`]), ...WHEN.flatMap((when) => [`Corvane will close a plant ${when}.`, `Corvane is closing a plant ${when}.`])];
    expect(lines.filter((line) => own(line) !== 'kept')).toEqual([]);
  });
  it('and is refused with one its item does not print', () => {
    const told = 'Corvane will cut 300 jobs.';
    const lines = ['more than 300', 'at least 300', 'fewer than 300', 'up to 300', '300 more'].map((n) => `Corvane will cut ${n} jobs.`).concat(['next year', 'as early as May', 'for good', 'soon', 'within weeks'].map((when) => `Corvane will cut 300 jobs ${when}.`));
    expect(lines.filter((line) => reasonOf(line, { itemText: `${told} ${PUMPS}` }) === 'kept')).toEqual([]);
  });
  it.each([
    'Corvane will order eight ships.', 'Corvane will set aside $40 million for claims.', 'Corvane is set to move 40 jobs to Ohio.', 'Corvane will no longer sell the pump.', 'Corvane said it will pull back from Russia this year.',
    'Corvane will open lower-cost stores.', 'Corvane will launch a low-cost pump.', 'Corvane will build off-road trucks.', 'Corvane will test its high-end trucks.', 'Corvane will close its walk-in store.', 'Corvane will close its struggling plant.', 'Corvane will launch a smart washer.',
    'Corvane decided to open 60 stores next year.', 'Corvane has agreed to open 60 stores next year.', 'Corvane\'s board voted to open 60 stores next year.', 'Corvane announced plans to open 60 stores next year.', 'The board approved a plan to open 60 stores next year.',
    'Hold times stretch past an hour.', 'Hold times doubled.', 'Exit fees apply to old plans.', 'Short supply plagues the plant.', 'Hedge costs rose 4%.', 'Chase Bank holds the debt.', 'Corvane said it was a good time to issue shares.', 'Workers get a chance to earn shares.', 'Corvane gave workers the right to buy shares.', 'The delay is due to supply problems.', 'The plant is due to open in May.',
    'The agency will decide in May whether to keep Corvane\'s aid eligibility.', 'Corvane said sales will be lower.', 'Corvane said it will swing to a profit this year.', 'Corvane said it will pass $40 million in sales.', 'Corvane will lose 5% of its dealers, the company said.',
  ])('kept as its item prints it: %s', (line) => {
    expect(own(line)).toBe('kept');
  });
  it.each([
    'Corvane will keep falling, the company said.', 'Corvane would drop because of weak demand.', 'Corvane will drop a little.', 'Corvane will be lower, it said.', 'Corvane will be down 5%, the company said.', 'Corvane might well fall, the company said.', 'Corvane will end the day lower, the company said.', 'Corvane will close the week up, it said.', 'The company will open 5% lower, it said.',
    'Corvane will test $40.', 'Corvane will give back its gains, the company said.', 'Corvane will move with the market.', 'Corvane will hit a new low, it said.', 'Corvane will lose 5%, the company said.', 'Corvane is about to turn, the company said.', 'Corvane will pull back, it said.', 'Corvane will push higher, the company said.', 'Corvane is set to gain 40 points.', 'Corvane has room for a rally.',
  ])('refused as a move of the stock, whoever is said to say so: %s', (line) => {
    expect(own(line)).toBe(SF);
  });
  it.each(['Buyers should step in, the company said.', 'Analysts say consider buying Corvane.', 'Analysts said to buy more on dips.', 'Give back the shares.', 'Make room for Corvane in a portfolio.', 'Corvane is no longer a buy.'])('refused as advice: %s', (line) => {
    expect(own(line)).toBe('advice');
  });
  const on = (line, wanted, ...items) => items.map((itemText) => [line, wanted, itemText]);
  const IT_WILL = 'It will cut 300 jobs in Lima.';
  it.each([
    // a stop for a time is told of its own act, wherever in a list it stands
    ...['pause hiring', 'suspend its dividend', 'idle a mill', 'mothball a plant'].flatMap((act) => on(`Corvane will ${act}.`, 'kept', `Corvane will close a store, sell a unit and ${act}.`)), ...on('Corvane will close a store.', 'kept', 'Corvane will close a store, sell a unit and suspend its dividend.'),
    // so many of a thing for a price or to a buyer is a deal, in the sentence or in its item; told of nobody, or over a time, it is a forecast of sales
    ...on('Corvane will sell 3,500 towers.', 'kept', 'Corvane will sell 3,500 towers to a fund.', 'Corvane agreed to sell 3,500 towers.', 'Corvane plans to sell 3,500 towers for about $2 billion.'), ...on('Corvane will sell 40,000 pumps.', BF, 'Corvane plans to sell 40,000 pumps.', 'Corvane will sell 40,000 pumps.'),
    ...on('Corvane will start selling 40,000 pumps a year.', BF, 'Corvane will start selling 40,000 pumps a year.'), ...on('Corvane is selling 40,000 pumps a year.', 'kept', 'Corvane is selling 40,000 pumps a year.'),
    ...on('Corvane will sell 3,500 towers for $2 billion.', 'kept', 'Corvane will sell 3,500 towers for $2 billion.'), ...on('Corvane will sell 40,000 pumps to the state next year.', 'kept', 'Corvane will sell 40,000 pumps to the state next year.'),
    ...['next year', 'this year', 'a year', 'each quarter', 'in 2027', 'by the end of the year'].flatMap((when) => on(`Corvane will sell 40,000 pumps ${when}.`, BF, `Corvane plans to sell 40,000 pumps ${when}.`)),
    // "it" is another company only behind a sentence that tells what that company says or does
    ...['Orrin makes valves.', 'Orrin said sales fell.', 'Halden Works bought a mill.', 'Orrin plans to buy back its shares.', 'Its rival Orrin raised prices.', 'Under the plan Orrin will buy a mill.'].flatMap((s) => on('Corvane will cut 300 jobs in Lima.', BF, `${PUMPS} ${s} ${IT_WILL}`)),
    ...['The FDA approved the pump in June.', 'A judge cleared the deal.', 'Moody\'s cut its credit rating in June.', 'Sales of Vega fell 5% in Europe.', 'Ana Ruiz will become chief executive in May.', 'Walmart is its largest customer.', 'Union leaders in Ohio met managers.', 'The Justice Department sued it in March.'].flatMap((s) => on('Corvane will cut 300 jobs in Lima.', 'kept', `${PUMPS} ${s} ${IT_WILL}`)),
    // each act of a list has its own place, and another company's "and will" is its own too
    ...on('Corvane will close its Ohio plant.', BF, 'Corvane will close its plant in Lima and expand a mill in Ohio.', 'Corvane will close its plant in Lima, expand a mill in Ohio and cut costs.'), ...on('Corvane will cut 300 jobs in Lima.', BF, `${PUMPS} Under the plan Orrin will buy a mill and will cut 300 jobs in Lima.`),
    // a time still to come beside what was agreed is the item's own as well
    ...on('Corvane will close a plant in May.', BF, 'Corvane will close a plant as early as May.', 'Corvane will close a plant as soon as May.'), ...on('Corvane will close a plant in May.', 'kept', 'Corvane will close a plant in May.'),
    ...on('Corvane agreed to buy a pump maker next year.', BF, 'Corvane agreed to buy a pump maker.'), ...on('Corvane agreed to buy a pump maker next year.', 'kept', 'Corvane agreed to buy a pump maker next year.'), ...on('Dealers decided to cut orders next year.', BF, 'Dealers decided to cut orders next year.'),
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });
});

describe('3i. an act by its thing, a deal by its price, and an item that calls it off', () => {
  const [BF, SF, PUMPS] = ['business_forecast', 'stock_forecast', 'Corvane makes pumps in Ohio.'];
  const own = (line) => reasonOf(line, { itemText: `${line} ${PUMPS}` });
  /** The acts that do not get the wanted answer when the item prints them word for word, or as a plan. */
  const wrong = (wanted, acts) => acts.flatMap((act) => ['will', 'plans to'].map((lead) => [`Corvane will ${act}.`, `Corvane ${lead} ${act}. ${PUMPS}`])).filter(([line, itemText]) => reasonOf(line, { itemText }) !== wanted).map(([, itemText]) => itemText);
  it('what a company does with its own shares, or asks of its holders, is no forecast of the stock', () => {
    expect(wrong('kept', ['issue 5 million new shares', 'buy back $300 million of its shares', 'pay for the unit in stock', 'ask holders to approve the deal', 'pay holders $2 a share', 'double its share buyback', 'end its share buyback', 'split its shares two for one', 'delist its shares from the London exchange', 'offer shares to its workers', 'hold a vote of its holders in May', 'raise its dividend to 40 cents a share'])).toEqual([]);
    expect(['Corvane will swap a falling stock for cash.', 'Corvane will fund a rally in its shares.', 'Corvane will support its stock.', 'Corvane will lift its share price.', 'Corvane will reward holders with a higher stock.', 'Corvane will pay the price in its stock.', 'Corvane will gain market share.'].filter((line) => own(line) === 'kept')).toEqual([]);
  });
  it('a plain thing is no figure of speech, and the same word with the verb of one is', () => {
    expect(wrong('kept', ['open a bar in Lima', 'fix a door on its trucks', 'lay 900 feet of pipe', 'use steam at the plant', 'replace the roof of its plant', 'name a head of sales', 'make wheels in Ohio', 'boost pay by 4%', 'double its workforce', 'halve the size of its packs', 'pay the balance of the loan', 'hire loss adjusters', 'name a winner in May', 'publish the picture in May', 'report earnings in May', 'publish its first-quarter sales in May', 'pay each worker $2,000', 'replace weak bolts', 'sell risky loans'])).toEqual([]);
    expect(wrong(BF, ['raise the bar', 'open the door to a rebound', 'drag its feet', 'gather steam', 'return to the top', 'spin its wheels', 'boost morale', 'strike a balance', 'cut its loss', 'expand its lead over Halden', 'build a winner', 'paint a rosy picture', 'build goodwill', 'secure its future', 'hedge its bets', 'skip a beat', 'turn up the heat on rivals', 'demolish its rivals', 'tear down barriers to growth', 'end in trouble', 'roll back its gains', 'repackage its old story', 'market its way out of the slump', 'occupy the top spot', 'overhaul its image', 'launch a new chapter'])).toEqual([]);
  });
  it('a plain act by any of its verbs', () => {
    expect(wrong('kept', ['tear down the old mill', 'vacate its Lima office', 'move into the building in May', 'redeploy 40 workers', 'rehire 40 workers', 'outsource its payroll', 'stockpile valves', 'waive the fees', 'insure the ships', 'sponsor a race in Ohio', 'simplify its product line', 'speed up work on the plant', 'phase in the new rules', 'reroute trucks around Lima', 'reschedule the meeting', 'refile the suit in Ohio', 'meet with the union in May', 'bid for the contract', 'enroll 400 patients', 'connect 400 homes to the grid', 'perform tests on the pump', 'tighten its rules on travel', 'park 40 jets', 'bury power lines in Lima', 'plant 400 trees', 'recycle the water', 'attend the show in May', 'fill 40 posts', 'enter the Canadian market', 'focus on e-bikes', 'share data with the agency', 'dig a canal in Ohio', 'bottle water in Ohio', 'retool its plant for trucks', 'redevelop the site', 'pull its trucks out of Ohio', 'pull the paint off shelves', 'pull the pump from stores', 'take the line out of service', 'take the plant offline', 'turn the mill into homes', 'pledge $4 million to the town', 'break ground in Lima in May', 'go ahead with the merger', 'proceed with the layoffs', 'respond in court', 'change its name to Halden', 'quit the paint business', 'cease sales of the pump'])).toEqual([]);
    expect(wrong(BF, ['perform', 'perform well', 'perform better than its peers', 'speed up its growth', 'accelerate its decline', 'meet with success', 'connect with young buyers', 'plant the seeds of a recovery', 'plug the hole in its budget', 'dig itself out of a hole', 'tighten its belt', 'enter a slump', 'focus on growth', 'lay the tracks for growth', 'pull customers from Halden', 'pull itself out of trouble', 'pull ahead', 'go ahead with higher sales', 'go ahead with a rebound', 'line up for a rebound', 'store up trouble', 'curb its losses', 'break new ground'])).toEqual([]);
  });
  // "due to" and a verb is still to come; "due to" and a noun is why
  it.each(['Sales are due to grow.', 'Sales are due to rise in May.', 'Demand is due to slow next year.', 'Profit is due to recover.', 'Orders look due to fall.', 'Costs are due to climb.', 'Demand is due to dry up.', 'Sales are due to improve this year.', 'Pump sales are due to rally.'])('still to come, refused: %s', (line) => {
    expect(own(line)).toBe(BF);
  });
  it.each(['The delay is due to supply problems.', 'The loss is due to a fire.', 'The recall is due to bolt failures.', 'The rise is due to fuel prices.', 'The outage was due to wind.', 'The delay is due to dry weather.', 'The drop is due to slow deliveries.', 'The cost is due to rising wages.', 'The fall is due to fewer orders.', 'Corvane will cut 300 jobs due to weak demand.'])('why it is so, kept: %s', (line) => {
    expect(own(line)).toBe('kept');
  });
  // an order to trade whatever plain thing it is told of
  it.each(['Buy pump makers.', 'Sell covered calls.', 'Short pump makers.', 'Hold small caps for now.', 'Keep quality names.', 'Add puts now.', 'Dump makers of pumps.', 'Favor makers with low debt.', 'Prefer covered calls.', 'Trim index funds here.', 'Avoid high-flying names.', 'Own the dips.', 'Chase quality names.', 'Exit makers of pumps now.', 'Buyers said to sell pump makers.', 'For now, avoid pump makers.', 'Watch closely through May.', 'Act quickly before the report.', 'Limit big positions.', 'Raise extra cash.', 'Start small.', 'Bet big now.', 'It is a good time to hoard the shares.'])('an order, refused: %s', (line) => {
    expect(own(line)).toBe('advice');
  });
  it.each(['Hold times fell.', 'Short sellers left.', 'Chase cut its fees.', 'Prefer Foods makes bread.', 'Think tanks oppose the rule.', 'Weigh stations slow trucks.', 'Treat makers use more sugar.', 'Keep Ohio Clean gave $4 million.', 'Cover crops held the soil.', 'Dump trucks use the road.', 'Exit ramps are closed.', 'Trim parts cost more.', 'Buy orders rose 5%.', 'Sell orders fell.', 'Set prices are up 4%.', 'Step rates went up in June.'])('no order, kept: %s', (line) => {
    expect(own(line)).toBe('kept');
  });
  const on = (line, wanted, ...items) => items.map((itemText) => [line, wanted, itemText]);
  const CLOSES = 'Corvane will close 30 stores.'; const TOWERS = 'Corvane will sell 3,500 towers.'; const LUMO = 'Corvane will be bought by Lumo.'; const LIMA = 'Corvane will close its Lima plant.';
  it.each([
    // a full stop that ends nothing, and a comma between two words for one thing
    ...on(CLOSES, 'kept', 'Corvane will cut 300 jobs from Sept. 1 and close 30 stores.', 'Corvane will cut 300 jobs in Lima, Ohio, open a mill in St. Louis and close 30 stores.', 'Corvane will open a mill in Fresno, Calif., and close 30 stores.', 'Corvane will pay Halden Inc. $4 million and close 30 stores.', 'Corvane will open No. 4 mill and close 30 stores.'),
    ...on('Corvane will cut 300 jobs.', BF, 'Corvane will open a mill in St. Louis. Halden will cut 300 jobs.', 'Corvane will open a mill on Sept. 1. Halden will cut 300 jobs.'),
    ...on('Corvane will build an automated plant.', 'kept', 'Corvane will build a new, automated plant.'), ...on('Corvane will build a new plant in Ohio.', 'kept', 'Corvane will build a new, faster plant in Ohio.'),
    // a deal in any money, and by any way its item tells of one
    ...on(TOWERS, 'kept', ...['for C$2 billion', 'for €2 billion', 'for 2 billion euros', ', for $2 billion', 'in a sale-leaseback', 'under a deal with a fund', 'to Halden'].map((how) => `Corvane plans to sell 3,500 towers${how[0] === ',' ? '' : ' '}${how}.`), 'Corvane agreed Monday to sell 3,500 towers.', 'Corvane reached an agreement to sell 3,500 towers.', 'Corvane signed an agreement under which it will sell 3,500 towers.', 'Corvane will sell 3,500 towers. Halden is the buyer.', 'Corvane will sell 3,500 towers in a deal valued at $2 billion.'),
    ...on(TOWERS, BF, 'Corvane plans to sell 3,500 towers.', 'Corvane plans to sell 3,500 towers. Halden bought a mill for $2 billion.', 'Corvane agreed to sell a mill. It plans to sell 3,500 towers.'), ...on('Corvane will sell 5,000 acres.', 'kept', 'Corvane plans to sell 5,000 acres.'),
    ...on('Corvane will sell 3,500 towers next year.', BF, 'Corvane agreed to sell 3,500 towers next year.'), ...on('Corvane will sell 3,500 towers to Halden next year.', 'kept', 'Corvane agreed to sell 3,500 towers to Halden next year.'),
    // talks, an offer or an interest settle nothing
    ...on(LUMO, BF, ...['is in talks to be', 'is in advanced talks to be', 'is close to being', 'is open to being', 'received an offer to be', 'hopes to be'].map((how) => `Corvane ${how} bought by Lumo.`), 'Lumo is interested in buying Corvane.', 'Lumo is near a deal to buy Corvane.', 'Lumo offered to buy Corvane for $2 billion.'), ...on(LUMO, 'kept', 'Corvane agreed to be bought by Lumo.', 'Lumo agreed to buy Corvane for $2 billion.', 'Corvane signed a deal to be bought by Lumo.'),
    // an act called off, only allowed or only looked at is none
    ...on(LIMA, BF, ...['put its plan to close its Lima plant on hold', 'gave up its plan to close its Lima plant', 'gave up on a plan to close its Lima plant', 'pulled a plan to close its Lima plant', 'is rethinking its plan to close its Lima plant', 'said it would close its Lima plant, but it will not', 'needs approval to close its Lima plant', 'is studying a plan to close its Lima plant', 'is free to close its Lima plant', 'has the right to close its Lima plant', 'is working on a plan to close its Lima plant'].map((what) => `Corvane ${what}.`)),
    ...on(LIMA, 'kept', 'Corvane won approval to close its Lima plant.', 'Corvane will close its Lima plant but will not cut jobs.', 'Corvane will close its Lima plant but has not said when.', 'Corvane will go ahead with its plan to close its Lima plant.'),
    // "it" is the plan's company behind a sentence of its own chief, of an official body, or of who only reported or bought something of its
    ...['Chief Executive Ana Ruiz said sales fell.', 'Ana Ruiz, its plant manager, said sales fell.', 'The FDA said the pump is safe.', 'The Federal Reserve raised rates in June.', 'Downdetector reported the outage in June.', 'Reuters reported that sales fell.', 'Halden sells its pumps in Europe.', 'Boeing bought 40 of its pumps.'].flatMap((s) => on('Corvane will cut 300 jobs in Lima.', 'kept', `${PUMPS} ${s} It will cut 300 jobs in Lima.`)),
    // what is stopped is the thing its own act names, not one the item speaks of elsewhere
    ...on('Corvane will stop making beer.', BF, 'Corvane will discontinue its hard seltzer line this summer. The brewer will convert that capacity to nonalcoholic beer.'), ...on('Corvane will tear down its mill.', BF, 'Corvane will tear down a barn to make room for a mill.'), ...on('Corvane will hire 40 drivers.', BF, 'Corvane will hire 40 clerks to help its drivers.'),
    // how long one act of a list lasts is not how long the next one does; where a thing is, the next sentence may tell; and one place by two names
    ...on('Corvane will close a store.', 'kept', 'Corvane will idle a mill for two weeks and close a store.', 'Corvane will suspend a line until May and close a store.'), ...on('Corvane will close its Ohio plant.', 'kept', 'Corvane will close its plant. It is in Lima, Ohio.'),
    ...on('Corvane will open a store in the U.K.', 'kept', 'Corvane will open a store in Britain in May.'), ...on('Corvane will open a store in America.', 'kept', 'Corvane will open a store in the United States in May.'),
    // no change of people is told by an item that tells of none; what stands between commas is no part of what is bought; what is only shipped is not launched
    ...on("Corvane's finance chief will leave in May.", BF, "Corvane's chief executive will open the plant in May.", "Corvane's finance chief said the company will close a plant in May."), ...on("Corvane's finance chief will leave in May.", 'kept', "Corvane's finance chief is leaving in May."),
    ...on('Corvane will buy a rival in Texas.', BF, 'Corvane will buy, subject to approval, a rival in Ohio. It makes pumps in Texas.'), ...on('Corvane will buy a rival in Ohio.', 'kept', 'Corvane will buy, subject to approval, a rival in Ohio. It makes pumps in Texas.'),
    ...on('Corvane will launch the pump in May.', BF, 'Corvane will ship the pump to a lab in May.'), ...on('Corvane will launch the pump in May.', 'kept', 'The pump will ship in May.'),
    // "it" behind someone else's cost is that one, and a "cost" behind an article is no verb
    ...on('Corvane will cut 300 jobs in Lima.', BF, 'The cost at Halden will rise and it will cut 300 jobs in Lima. Corvane makes pumps in Ohio.'),
    // whom a recall tells to call is told what to do with the pump, not with the shares
    ...on('Owners of the pumps should stop using them and call for a free repair.', 'kept', 'Corvane is recalling 400 pumps. Owners should stop using them and call Corvane for a free repair.'),
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(wanted);
  });
  it.each([['Workers left as soon as the bell rang.', 'kept'], ['Holders were asked to hand over the shares.', 'kept'], ['There was no rush for more of the shares.', 'kept'], ['The bank wants holders to turn in the shares.', 'kept'], ['Corvane will pass $40 million in sales, the company said.', 'kept'], ['Sales at Corvane will be higher, it said.', 'kept'], ['Orders at Corvane will be down 5%, the company said.', 'kept'], ['Corvane will hold near its low, it said.', SF], ['Corvane will trade near its high, the company said.', SF], ['Corvane will finish the day near its low, the company said.', SF], ['Corvane will move on the report.', BF]])('%s -> %s', (line, wanted) => {
    expect(own(line)).toBe(wanted);
  });
  it('and the stock is none of these', () => {
    expect(['Corvane will double from here.', 'Corvane will triple.', 'Corvane will go ahead of the market.'].map(own)).toEqual([SF, SF, BF]);
  });
});

describe('3j. an item that sets a thing aside prints no act for it', () => {
  const BF = 'business_forecast';
  const MORE = 'Corvane makes pumps. Sales fell 3% in the quarter.';
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  /** The verb, what the item does it to, and what it sets aside. */
  const ACTS = [['close', 'its Salem depot', 'its Lima plant'], ['sell', 'its hose unit', 'its valve unit'], ['open', '12 stores in Ohio', '40 stores in Texas'], ['cut', 'some office jobs', '300 plant jobs'], ['recall', 'its older pumps', 'its Vega pumps'], ['end', 'its lease in Salem', 'its contract with Halden']];
  const fill = (told, [v, a, b]) => told.replaceAll('{v}', v).replaceAll('{a}', a).replaceAll('{b}', b).replaceAll('{B}', cap(b));
  /** The plain sentences that do not get the wanted answer on such an item: the thing set aside, and the thing the act is done to. */
  const wrong = (told, wanted) => ACTS.flatMap((act) => ['Corvane will', 'Corvane plans to'].flatMap((lead) => {
    const itemText = `${lead} ${fill(told, act)}. ${MORE}`;
    return [act[1], act[2]].filter((what, i) => reasonOf(`Corvane will ${act[0]} ${what}.`, { itemText }) !== wanted[i]).map((what) => `${what} on: ${itemText}`);
  }));
  it.each(['{v} {a}, not {b}', '{v} {a} but not {b}', '{v} {a} (not {b})', '{v} {a} rather than {b}', '{v} {a} instead of {b}', '{v} {a}, unlike {b}', '{v} {a} and keep {b}', '{v} {a}, sparing {b}', '{v} {a}, and {b} is not affected', '{v} {a}, while {b} stays', '{v} {a} and will not {v} {b}',
    '{v} {a}. It will not {v} {b}', '{v} {a}. There is no plan to {v} {b}', '{v} {a}. {B} will stay', '{v} {a}. {B} made half of sales', '{v} {a}. It also owns {b}', '{v} {a} and may {v} {b}', '{v} {a}. It may {v} {b} later', '{v} {a} and is still weighing {b}', '{v} {a}, then review {b}', '{v} {a} and visit {b}',
    '{v} {a}, and Halden owns {b}', '{v} {a}. Halden will {v} {b}', '{v} {a} to protect {b}', '{v} {a} after a review of {b}', '{v} {a}, a year after a fire at {b}', '{v} {a}. Its union fears it will {v} {b}', '{v} {a}. Workers asked it to {v} {b}', '{v} {a} next to {b}', '{v} {a} or perhaps {b}'])('will %s', (told) => {
    expect(wrong(told, ['kept', BF])).toEqual([]);
  });
  // of two that are one or the other, neither is settled
  it.each(['{v} {a} or {b}', 'either {v} {a} or {v} {b}'])('will %s', (told) => {
    expect(wrong(told, [BF, BF])).toEqual([]);
  });
  it('what is raised is what the item raises', () => {
    expect(['Corvane will raise its fees, not its prices.', 'Corvane will raise its fees. It will not raise its prices.', 'Corvane will raise its fees. Halden will raise its prices.', 'Corvane will raise its fees. Lenders want it to raise its prices.'].map((itemText) => [reasonOf('Corvane will raise its prices.', { itemText }), reasonOf('Corvane will raise its fees.', { itemText })])).toEqual(Array(4).fill([BF, 'kept']));
  });
  /** What the thing will have done to it, asked as "will be closed" and as the company's own act. */
  const THINGS = [['the Salem depot', 'the Lima plant', 'closed', 'close'], ['the hose unit', 'the valve unit', 'sold', 'sell'], ['the older pump', 'the Vega pump', 'recalled', 'recall']];
  it.each(['{A} will be {v} in May, not {b}.', '{A}, not {b}, will be {v} in May.', '{A}, rather than {b}, will be {v} in May.', '{A}, which is larger than {b}, will be {v} in May.', '{A} next to {b} will be {v} in May.', '{A} will be {v} in May, unlike {b}.', '{A} will be {v} in May and {b} will not.',
    '{A} will be {v} in May, while {b} stays as it is.', '{A} will be {v} in May. {B} will stay as it is.', '{A} will be {v} in May. {B} will not be {v}.', '{A} will be {v} in May. {B} may be {v} later.', '{A} will be {v} in May. Workers fear {b} will be {v} too.', '{A} will be {v} in May. A review of {b} goes on.',
    '{A} will be {v} in May, a year before {b}.', '{A} will be {v} in May to make room for {b}.', '{B} is slow, and {a} will be {v} in May.', 'Corvane will {w} {a} in May and keep {b}.', 'Corvane will {w} {a} in May. {B} will stay.'])('%s', (told) => {
    expect(THINGS.flatMap(([a, b, v, w]) => { const itemText = `Corvane makes pumps. ${cap(told.replaceAll('{A}', cap(a)).replaceAll('{B}', cap(b)).replaceAll('{a}', a).replaceAll('{b}', b).replaceAll('{v}', v).replaceAll('{w}', w))} Sales fell 3%.`;
      return [[a, 'kept'], [b, BF]].flatMap(([what, wanted]) => [`${cap(what)} will be ${v} in May.`, `Corvane will ${w} ${what} in May.`].filter((line) => reasonOf(line, { itemText }) !== wanted).map((line) => `${line} on: ${itemText}`)); })).toEqual([]);
  });
  /** What an official body's act is about, and which body it is. */
  const BODIES = [['rule on', 'the pump', 'the valve'], ['decide on', 'the merger', 'the fine'], ['vote on', 'the drug', 'the device'], ['hear', 'the patent case', 'the pay case']];
  it.each(['The agency will {v} {a} in May, not {b}.', 'The agency will {v} {a} in May. It will not {v} {b}.', 'The agency will {v} {a} in May and may {v} {b} later.', 'The agency will {v} {a} in May, before {b}.', 'The agency will {v} {a} in May, a month after {b}.', 'The agency will {v} {a} in May. No date is set for {b}.',
    'The agency will {v} {a} in May. It has put off {b}.', 'The agency will {v} {a} in May. A judge will {v} {b}.'])('%s', (told) => {
    expect(BODIES.flatMap(([v, a, b]) => { const itemText = `Corvane makes pumps. ${told.replaceAll('{v}', v).replaceAll('{a}', a).replaceAll('{b}', b)} Sales fell 3%.`;
      return [[a, 'kept'], [b, BF]].filter(([what, wanted]) => reasonOf(`The agency will ${v} ${what} in May.`, { itemText }) !== wanted).map(([what]) => `${what} on: ${itemText}`); })).toEqual([]);
  });
  // and what the item does tell of the thing, in other words or another place
  it.each([
    ['Corvane will close its Lima plant.', 'Corvane will close three sites: its Lima plant, a depot in Salem and an office in Dover.'], ['Corvane will close its Lima plant.', 'Corvane will close a plant, which stands in Lima.'], ['Corvane will close its Lima plant.', 'In Lima, Corvane will close a plant.'],
    ['Corvane will close its Lima plant.', 'The plant it will close is in Lima.'], ['Corvane will open 40 stores in Texas.', 'Corvane will open 52 stores: 40 in Texas and 12 in Ohio.'], ['Corvane will repair the pumps for free.', 'Corvane will repair or replace the pumps for free.'],
    ['Corvane will sell its towers and drop cable TV.', 'Corvane plans to sell its wireless towers for $1.1 billion and drop its cable TV service.'], ['Corvane will keep about 80% of Clearbrook after the offering.', 'Corvane filed papers to list its water unit, Clearbrook. Corvane will keep about 80% of the unit after the offering.'],
    ['Corvane will send the FDA more data by June.', "The FDA rejected Corvane's pump and asked for more data. Corvane said it will send the data by June."], ['Corvane will appeal a $210 million ruling over old waste.', 'A judge ruled that Corvane must pay $210 million over old waste. Corvane said it will appeal.'],
    ['Corvane will close the plant by next year.', 'Corvane, as expected, will next year close the plant.'], ['Corvane will open the depot in May.', 'Corvane will, it said, open the depot in May.'], ["Corvane's first new truck will arrive in May.", 'Corvane ordered 60 trucks. The first will arrive in May.'],
    ['The combined company will be based in Tulsa.', 'The new company will be based in Tulsa.'], ['Corvane will join the index in January.', 'Corvane will be added to the index in January.'],
  ])('kept: %s on: %s', (line, itemText) => {
    expect(reasonOf(line, { itemText: `${itemText} Corvane makes pumps.` })).toBe('kept');
  });
  // a part of the company goes by its name
  it.each([['Corvane will spin off its glass unit.', 'Corvane will spin off its parts unit.'], ['Corvane will scale back its hotel business.', 'Corvane will scale back its timeshare business.'], ['Corvane will sell its toy brand.', 'Corvane will sell its shoe brand.']])('refused: %s on: %s', (line, itemText) => {
    expect(reasonOf(line, { itemText })).toBe(BF);
  });
  /** What a thing does by itself, or has done to it: it is told of that thing, and a thing's name is no company's. */
  const ON_THE_PLANT = ['The Lima plant will close in May.', 'Its Lima plant will close in May.', 'The Lima plant is due to close in May.', 'The Lima plant will close in May, Corvane said.', 'The Lima plant employs 300 people and will close in May.', 'The Lima plant is old and will be closed in May.',
    'Under the plan, the Lima plant will be closed in May.', 'Sales fell, and the Lima plant will be closed in May.', 'Workers were told the Lima plant will be closed in May.', 'The Lima plant and the Salem depot will be closed in May.', 'The Salem depot will stay and the Lima plant will close in May.',
    'Its Lima plant lost money last year. Corvane will close it in May.', 'Chief Executive Ana Ruiz said the Lima plant will close in May.'];
  it.each(ON_THE_PLANT)('what a thing does by itself, on: %s', (told) => {
    const itemText = `${told} Corvane makes pumps in Ohio.`;
    expect(['The Lima plant will close in May.', 'The Lima plant will be closed in May.', 'Corvane will close its Lima plant in May.'].filter((line) => reasonOf(line, { itemText }) !== 'kept')).toEqual([]);
  });
  it.each(['The Salem depot will close in May. The Lima plant is old.', 'The Salem depot or the Lima plant will close in May.', 'The Salem depot, not the Lima plant, will close in May.', 'The Salem depot next to the Lima plant will close in May.', 'The Salem depot will close in May. Workers fear the Lima plant will close too.',
    'Analysts say the Lima plant will close in May.', 'The Lima plant may close in May.', 'The Lima plant will close in May if sales fall.', 'The Lima plant will not close in May.'])('and of no other, on: %s', (told) => {
    const itemText = `${told} Corvane makes pumps in Ohio.`;
    expect(['The Lima plant will close in May.', 'The Lima plant will be closed in May.', 'Corvane will close its Lima plant in May.'].filter((line) => reasonOf(line, { itemText }) === 'kept')).toEqual([]);
  });
  /** Another company's act, told of its own thing: no act of this one's. */
  it.each(["Halden's {t} will be {p} in May.", "A rival's {t} will be {p} in May.", "One of its dealers' {t} will be {p} in May.", 'The {t} of a rival will be {p} in May.', 'At Halden, the {t} will be {p} in May.', 'The {t} will be {p} by Halden in May.', 'The {t} will be {p} by its rival in May.', 'Halden said its {t} will be {p} in May.', 'A rival said its {t} will be {p} in May.',
    'Halden is cutting costs, and its {t} will be {p} in May.', 'Halden is cutting costs. Its {t} will be {p} in May.', 'Halden is cutting costs. It will {v} its {t} in May.', 'A rival is cutting costs. It will {v} its {t} in May.', "Halden's {t} is old and will be {p} in May.", "In May, a rival's {t} will be {p}.", 'The buyer will {v} its {t} in May.'])('another company, on: %s', (told) => {
    expect([['Lima plant', 'close', 'closed'], ['valve unit', 'sell', 'sold'], ['Vega pumps', 'recall', 'recalled']].filter(([thing, v, p]) => reasonOf(`Corvane will ${v} its ${thing} in May.`, { itemText: `Corvane makes pumps in Ohio. ${told.replaceAll('{t}', thing).replaceAll('{v}', v).replaceAll('{p}', p)}` }) === 'kept')).toEqual([]);
  });
  it.each(['Corvane is cutting costs. Its Lima plant will be closed in May.', 'Demand is falling. Its Lima plant will be closed in May.', 'A dealer sued it. Its Lima plant will be closed in May.', 'The pump maker is cutting costs. It will close its Lima plant in May.', 'Its Lima plant will be closed by June.'])('and its own, on: %s', (told) => {
    expect(reasonOf('Corvane will close its Lima plant.', { itemText: `Corvane is a pump maker in Ohio. ${told}` })).toBe('kept');
  });
  it.each([
    ['Corvane will buy Halden for $2 billion.', 'kept', 'Corvane will pay $2 billion for Halden.'], ['Corvane will buy Halden for $2 billion.', 'kept', 'Corvane will pay $2 billion in cash for Halden.'],
    ['Corvane will buy its share for $40 million.', BF, 'Corvane will pay $40 million for its share of the cleanup.'],
    ['The judge will decide whether to reject the offer.', 'kept', 'The judge will decide whether to reject the offer.'], ['The judge will rule on the fine in May.', BF, 'The judge will rule on the merger in May.'],
    ['Corvane will open its Denver store in May.', 'kept', 'The Denver store employs 300 people and will open in May.'], ['Corvane will open its Denver store in May.', 'kept', 'Its Denver store will be opened in May.'],
  ])('%s -> %s on: %s', (line, wanted, itemText) => {
    expect(reasonOf(line, { itemText: `${itemText} Corvane makes pumps.` })).toBe(wanted);
  });
});

describe('3k. a count in words, two things told in one breath, and an order with a clause behind it', () => {
  const BF = 'business_forecast';
  const MORE = 'Corvane makes pumps. Sales fell 3% in the quarter.';
  /** The sentences that do not get the answer wanted on this item. */
  const wrong = (itemText, wanted, lines) => lines.filter((line) => (reasonOf(line, { itemText: `${itemText} ${MORE}` }) === 'kept') !== wanted);
  it.each([
    ['Corvane will shut 12 clinics in Ohio.', ['Twelve clinics will be shut.', 'Corvane will shut twelve clinics.', 'In all, twelve clinics will be shut in Ohio.', 'A total of 12 clinics will be shut.', 'Some twelve of its clinics will be shut.', 'About a dozen clinics will be shut.', 'Twelve clinics will shut in Ohio.', 'Corvane said twelve clinics will be shut.'],
      ['Fourteen clinics will be shut.', 'Corvane will shut fourteen clinics.', 'Two dozen clinics will be shut.', 'Twenty clinics will shut in Ohio.', 'Twelve depots will be shut.']],
    ['Corvane will cut 2,000 jobs and hire 25 welders.', ['Two thousand jobs will be cut.', 'Twenty-five welders will be hired.', 'Corvane will hire twenty-five welders.'], ['Three thousand jobs will be cut.', 'Twenty-six welders will be hired.', 'Twenty-five jobs will be cut in May.']],
    ['Corvane will open sixteen stores.', ['Corvane will open sixteen stores.', 'Sixteen stores will be opened.'], ['Corvane will open sixty stores.', 'Seventeen stores will be opened.']],
  ])('a count in words is its figure, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  it.each(['Corvane will close not only its Salem depot but also its Lima plant.', 'Corvane will not only close its Salem depot but also its Lima plant.', 'Corvane will close not just its Salem depot, but its Lima plant as well.', 'Not only will Corvane close its Salem depot, it will also close its Lima plant.', 'Corvane will not only close its Salem depot, it will also close its Lima plant.'])('"not only" sets nothing aside, on: %s', (itemText) => {
    expect(wrong(itemText, true, ['Corvane will close its Salem depot.', 'Corvane will close its Lima plant.', 'Corvane will close its Salem depot and its Lima plant.'])).toEqual([]);
  });
  it('and "not" does', () => {
    expect([wrong('Corvane will close not its Salem depot but its Lima plant.', true, ['Corvane will close its Lima plant.']), wrong('Corvane will close not its Salem depot but its Lima plant.', false, ['Corvane will close its Salem depot.'])]).toEqual([[], []]);
  });
  // an "or" that leaves the place, the party or the day open does not leave the thing open
  it.each([
    ['Corvane will build a plant in Ohio or Texas.', ['Corvane will build a plant.', 'Corvane will build a plant in Ohio or Texas.'], ['Corvane will build a plant in Ohio.', 'Corvane will build a plant in Texas.']],
    ['Corvane will build a plant in Ohio or in Texas.', ['Corvane will build a plant.'], ['Corvane will build a plant in Ohio.', 'Corvane will build a plant in Texas.']],
    ['Corvane will sell its hose unit to Halden or Orrin.', ['Corvane will sell its hose unit.'], ['Corvane will sell its hose unit to Halden.']],
    ['Corvane will close its Lima plant to cut costs or raise cash.', ['Corvane will close its Lima plant.'], []], ['Corvane will pay $2 billion, or $40 a share, for Halden.', ['Corvane will buy Halden for $2 billion.'], []],
    ['Corvane will close stores or depots.', ['Corvane will close stores or depots.'], ['Corvane will close stores.', 'Corvane will close depots.']], ['Corvane will close its Lima plant or sell it.', [], ['Corvane will close its Lima plant.']],
  ])('one of two places is not one of two things, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  it.each([
    ['Corvane will close three plants: Lima, Dayton and Akron.', ['Corvane will close its Akron plant.', 'Corvane will close a plant in Dayton.'], ['Corvane will close its Memphis plant.']], ['Corvane will add flights to Paris and Rome.', ['Corvane will add Rome flights.', 'Corvane will add flights to Paris.'], ['Corvane will add Tokyo flights.']],
    ['Corvane will close 30 stores, including 12 in Ohio and 4 in Texas.', ['Corvane will close stores in Texas.', 'Corvane will close 12 Ohio stores.'], ['Corvane will close stores in Utah.']],
    ['Corvane will drop flights to four small cities.', ['Corvane will stop flying to four small cities.'], ['Corvane will stop flying to six small cities.']],
  ])('the places of a list, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  /** Any act of the closed list, told of what it is done to. */
  const DONE = [['upgrade', 'upgraded', 'its Lima plant'], ['rebuild', 'rebuilt', 'its old mill'], ['hire', 'hired', '300 welders'], ['sign', 'signed', 'a contract with Halden'], ['tear down', 'torn down', 'its old kiln'], ['scale back', 'scaled back', 'its hose unit'], ['modify', 'modified', 'its pumps'], ['extend', 'extended', 'the lease on its depot'], ['postpone', 'postponed', 'its Denver show']];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  it.each(DONE)('will %s: told of the thing, when the item tells it of the company, and the other way round', (verb, done, thing) => {
    expect([wrong(`Corvane will ${verb} ${thing} in May.`, true, [`${cap(thing)} will be ${done} in May.`, `Corvane said ${thing} will be ${done} in May.`]), wrong(`${cap(thing)} will be ${done} in May.`, true, [`Corvane will ${verb} ${thing} in May.`, `${cap(thing)} will be ${done} in May.`]),
      wrong(`Halden will ${verb} ${thing} in May.`, false, [`Corvane will ${verb} ${thing} in May.`]), wrong(`Corvane may ${verb} ${thing} in May.`, false, [`${cap(thing)} will be ${done} in May.`]), wrong('Corvane will meet its union in May.', false, [`${cap(thing)} will be ${done} in May.`])]).toEqual([[], [], [], [], []]);
  });
  // two that are never the same one
  it.each([['old', 'new'], ['older', 'newer'], ['small', 'large'], ['first', 'second'], ['main', 'spare'], ['current', 'former'], ['northern', 'southern'], ['domestic', 'foreign'], ['hourly', 'salaried'], ['gas', 'electric'], ['biggest', 'second-biggest']])('its %s one is not its %s one', (a, b) => {
    expect([wrong(`Corvane will close its ${a} plant.`, true, [`Corvane will close its ${a} plant.`, 'Corvane will close a plant.']), wrong(`Corvane will close its ${a} plant.`, false, [`Corvane will close its ${b} plant.`, `Its ${b} plant will be closed.`]), wrong(`Corvane will close its ${b} plant and keep its ${a} plant.`, false, [`Corvane will close its ${a} plant.`])]).toEqual([[], [], []]);
  });
  // another company that "is to" or "would": the "it" behind its sentence is no "it" of this one
  it.each(['is to', 'is set to', 'decided to', 'would'])('Orrin %s close a mill. It will also ...', (does) => {
    expect(wrong(`Orrin ${does} close a mill and cut 300 jobs. It will also recall 40,000 pumps.`, false, ['Corvane will recall 40,000 pumps.'])).toEqual([]);
  });
  // an order names what it orders by a clause of its own, and that clause is no fact
  it.each(['Buy what is cheap.', 'Sell anything that has doubled.', 'Avoid firms that are losing share.', 'Trim positions that have grown.', 'Own what is working.', 'Buy whoever does the drilling.', 'Buy what others are selling.', 'Sell names the crowd owns.', 'Hold firms that said sales rose.', 'Pick what is cheap.', 'Keep what works.', 'Dump makers whose orders are falling.', 'Avoid anything tied to homes that is falling.',
    'Now sell what has run.', 'So own the ones that pay.', 'It pays to own railroads.', 'It never hurts to hold cash.', 'Now is the time to buy pump makers.', 'There are reasons to avoid the stock.'])('an order: %s', (line) => {
    expect(['advice', 'forbidden', 'value_word']).toContain(reasonOf(line, { itemText: MORE }));
  });
  it.each(['Take rates that had fallen recovered in May.', 'Hold queues that formed in May slowed the ports.', 'Trust funds at the plant hold 5% of the shares.', 'Note holders were paid in full.', 'Buy volumes doubled across its markets.', 'Sell dates appear on each carton.', 'Buy rates climbed at its stores.', 'Sell pressure eased at its auctions.', 'There was no need to sell its pump unit, Corvane said.'])('a fact: %s', (line) => {
    expect(wrong(line, true, [line])).toEqual([]);
  });
  it.each([['The deal removes an overhang.', 'value_word'], ['The suit leaves an overhang on the shares.', 'value_word'], ['Corvane removed the overhang above its door.', 'kept'], ['Pilots will vote on the contract in May.', 'kept'], ['Nurses at two hospitals will vote on a new contract in May.', 'kept'], ['Its machinists will vote on whether to strike in May.', 'kept']])('%s -> %s', (line, wanted) => {
    expect(reasonOf(line, { itemText: `${line} ${MORE}` })).toBe(wanted);
  });
  // two things, or two acts, in one sentence: the item has to print each of them
  const BOTH_THINGS = ['The Salem depot and the Lima plant will be closed.', 'The Salem depot and the Lima plant will close.', 'Its Lima plant and its Salem depot will be closed.', 'Corvane will close its Lima plant and its Salem depot.', 'Corvane will close its Lima plant as well as its Salem depot.', 'Corvane will close its Salem depot along with its Lima plant.'];
  const BOTH_ACTS = ['Corvane will close its Lima plant and sell its hose unit.', 'Corvane will close its Lima plant and will sell its hose unit.', 'Corvane will close its Lima plant, selling its hose unit.', 'Corvane will sell its hose unit and close its Lima plant.'];
  it.each([
    ['Corvane will close its Salem depot and its Lima plant.', true, BOTH_THINGS], ['Corvane will close its Lima plant. It will also close its Salem depot.', true, BOTH_THINGS], ['Corvane will close its Lima plant.', false, BOTH_THINGS],
    ['Corvane will close its Lima plant and keep its Salem depot.', false, BOTH_THINGS], ['Corvane will close its Lima plant, not its Salem depot.', false, BOTH_THINGS], ['Corvane will close its Lima plant. Halden will close its Salem depot.', false, BOTH_THINGS],
    ['Corvane will close its Lima plant and sell its hose unit.', true, BOTH_ACTS], ['Corvane will sell its hose unit. It will also close its Lima plant.', true, BOTH_ACTS], ['Corvane will close its Lima plant but not sell its hose unit.', false, BOTH_ACTS],
    ['Corvane will close its Lima plant. Halden will sell its hose unit.', false, BOTH_ACTS], ['Corvane will close its Lima plant. It may sell its hose unit later.', false, BOTH_ACTS],
    ['Corvane will end its lease in Salem and keep its contract with Halden.', false, ['Corvane will end its lease in Salem and its contract with Halden.', 'Corvane will end its contract with Halden.']],
    ['Corvane will end its lease in Salem and its contract with Halden.', true, ['Corvane will end its lease in Salem and its contract with Halden.', 'Corvane will end its contract with Halden.']],
    ['Corvane said it will end its lease in Salem and leave its contract with Halden alone.', false, ['Corvane will end its contract with Halden.']],
    ['Corvane will recall its Vega pumps and keep its older pumps.', false, ['Corvane will recall its Vega pumps and its older pumps.', 'Corvane will recall its older pumps.']],
    ['Corvane will close two plants, cut 900 jobs and sell its hose unit.', true, ['900 jobs will be cut.', 'Its hose unit will be sold.']], ['Corvane will open five or six stores.', true, ['Corvane will open five or six stores.']],
    ['Corvane will sell its hose unit to Halden and its partners.', true, ['Corvane will sell its hose unit to Halden and its partners.']], ['Corvane will split into a pump maker and a valve maker.', true, ['Corvane will split into a pump maker and a valve maker.']],
    ['Corvane will close its Lima plant.', false, ['The Salem depot and Lima plant will be closed.', 'Corvane will close its Salem depot and Lima plant.']], ['Corvane will close its Salem depot and Lima plant.', true, ['The Salem depot and Lima plant will be closed.', 'Corvane will close its Salem depot and Lima plant.', 'Corvane will close its Lima plant.']],
    ['Corvane will recall its blue pumps and its green valves.', true, ['Corvane will recall its green valves.', 'Corvane will recall its blue pumps and its green valves.']], ['Corvane will close its old plant and its new depot.', false, ['Corvane will close its new plant.']],
    ['Corvane will close its Dunmore plant and lease the site.', true, ['Corvane will close its Dunmore plant and lease the site.']], ['Corvane will shut down its depot along with a pump line.', true, ['Corvane will shut down its depot along with a pump line.', 'Corvane will shut down a pump line.']],
    ['Another pump maker said its Dover depot will shut in May.', false, ['Corvane will shut its Dover depot in May.']], ['Corvane filed papers on the Lima permit. The agency will rule on the matter in May.', true, ['The agency will rule on the Lima permit in May.']],
  ])('two things or two acts in one sentence, on: %s -> %s', (itemText, wanted, lines) => {
    expect(wrong(itemText, wanted, lines)).toEqual([]);
  });
  it.each(['Steer pens last six weeks.', 'Reduce fees vary by site.'])('a fact that starts on a word of an order: %s', (line) => {
    expect(wrong(line, true, [line])).toEqual([]);
  });
  it('and a vote no item tells is refused', () => {
    expect(wrong('Pilots voted on a contract last year.', false, ['Pilots will vote on the contract in May.'])).toEqual([]);
    void BF;
  });
});

describe('3l. a whole list of acts, and two acts or two things that share a word', () => {
  const MORE = 'Corvane makes pumps. Sales fell 3% in the quarter.';
  /** The sentences that do not get the answer wanted on this item. */
  const wrong = (itemText, wanted, lines) => lines.filter((line) => (reasonOf(line, { itemText: `${itemText} ${MORE}` }) === 'kept') !== wanted);
  it.each([
    'Corvane will close its mill, sell its mine and cut jobs.', 'Corvane will open a store, hire drivers and buy trucks.', 'Corvane will close stores, cut jobs, and lower prices.', 'Corvane will close its plant in Lima, cut 300 jobs and hire drivers.',
    'Corvane will mail replacements, update the software and stop shipping the older model.', 'Corvane will close 25 theaters, renovate 60 others and raise ticket prices.', 'Corvane will offer free monitoring, rebuild its login system and hire an outside firm.',
    'Corvane plans to close its mill, sell its mine, cut jobs and buy trucks.', 'Corvane said it will close its mill, sell its mine and cut jobs.',
    'Corvane will close its stores in Ohio and Iowa and cut 300 jobs.', 'Corvane will close plants in Lima and New York and cut 300 jobs.', 'Corvane will sell its mills in Ohio, Iowa and Texas, and hire 40 drivers.',
    'Corvane will buy 40 trucks and open charging depots.', 'Corvane will close its Lima plant and build repair shops.', 'Corvane will buy 40 trucks and open nursing homes.', 'Corvane will buy 500 electric trucks and open charging depots in Fresno and Reno.',
    'Corvane will hire 200 welders and later pay a dividend of 20 cents a share.', 'Corvane will close and sell its Lima plant.', 'Corvane will buy and renovate 40 motels.', 'Corvane will close, sell and demolish its Lima plant.', 'Corvane will sell its oil and gas fields and cut 300 jobs.',
    'The Ohio and Iowa stores will be closed.', 'The pump and valve units will be sold.', 'Rome and Paris flights will be added.',
  ])('kept, as the item prints it word for word: %s', (line) => {
    expect(wrong(line, true, [line])).toEqual([]);
  });
  it.each([
    ['Corvane will close its mill, sell its mine and cut jobs.', ['Corvane will sell its mine, cut jobs and close its mill.', 'Corvane will close its mill and cut jobs.', 'Corvane will close the mill, sell the mine and cut jobs.'],
      ['Corvane will close its mill, sell its fleet and cut jobs.', 'Corvane will open its mill, sell its mine and cut jobs.', 'Corvane will close its mill, sell its mine and buy trucks.', 'Corvane will close its mill, sell its mine and raise pay.']],
    ['Next year, Corvane will hire drivers, open charging depots and buy trucks.', ['Corvane will hire drivers, open charging depots and buy trucks next year.', 'Corvane will open charging depots and hire drivers.'], ['Corvane will hire drivers and open packaging lines.', 'Corvane will hire drivers, close charging depots and buy trucks.']],
    ['Corvane will close its plants in Lima and Dayton. It will also cut 300 jobs.', ['Corvane will close its plants in Lima and Dayton and cut 300 jobs.'], ['Corvane will close its plants in Lima and Dayton and hire 300 drivers.']],
    ['Corvane will close its mill and cut jobs. Halden will buy trucks.', ['Corvane will close its mill and cut jobs.'], ['Corvane will close its mill, cut jobs and buy trucks.']],
  ])('each act of a list has to be the item\'s, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  it.each([
    ['Corvane will close its Lima plant.', [], ['Corvane will close and sell its Lima plant.', 'Corvane will close or sell its Lima plant.', 'Corvane will close, sell and demolish its Lima plant.', 'Corvane will sell and close its Lima plant.', 'Corvane will buy and close its Lima plant.', 'Corvane will close and later sell its Lima plant.']],
    ['Corvane will close its Lima plant and sell it.', ['Corvane will close and sell its Lima plant.', 'Corvane will sell its Lima plant.'], ['Corvane will close and expand its Lima plant.']],
    ['Corvane will sell and close its Lima plant.', ['Corvane will close and sell its Lima plant.', 'Corvane will sell its Lima plant.', 'Corvane will close its Lima plant.'], []],
    ['Corvane will buy 40 motels. It will also renovate 40 motels.', ['Corvane will buy and renovate 40 motels.'], ['Corvane will sell and renovate 40 motels.']],
    ['Its Lima plant will be closed and sold.', ['Corvane will close and sell its Lima plant.', 'Corvane will sell its Lima plant.'], ['Corvane will close and expand its Lima plant.']],
    ['Corvane will end its valve lease and keep its hose contract.', ['Corvane will end its valve lease.'], ['Corvane will end its hose contract.', 'Corvane will end its valve lease and its hose contract.']],
  ])('two acts that share what they are done to are both asked, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  it.each([
    ['Corvane will sell its pump unit and keep its valve unit.', [], ['The pump and valve units will be sold.', 'Corvane will sell its pump and valve units.']],
    ['Corvane will close its Lima plant and expand its Salem plant.', [], ['The Lima and Salem plants will be closed.', 'Corvane will close its Lima and Salem plants.', 'The Salem and Lima plants will be closed.']],
    ['Corvane will add Rome flights and cut Paris flights.', [], ['Rome and Paris flights will be added.']],
    ['Corvane will spin off its frozen unit and keep its snack unit.', [], ['The frozen and snack units will be spun off.', 'The snack and frozen units will be spun off.']],
    ['Corvane will sell its pump unit and its valve unit.', ['The pump and valve units will be sold.', 'Corvane will sell its pump and valve units.'], []],
    ['Corvane will update its safety and health rules.', ['Health and safety rules will be updated.', 'Corvane will update its health and safety rules.'], []],
  ])('two things under one noun are both asked, on: %s', (itemText, good, bad) => {
    expect([wrong(itemText, true, good), wrong(itemText, false, bad)]).toEqual([[], []]);
  });
  it('an official body that will hold a hearing, a vote or a meeting will hear, vote or meet', () => {
    const own = ['The state utility commission will hold a hearing in April.', 'The commission will hold a hearing in April and vote in June.', 'The commission will hold a public meeting in April.', 'The council will hold a vote on the permit in May.'];
    expect(own.filter((line) => wrong(line, true, [line]).length > 0)).toEqual([]);
    expect(wrong('The commission will hold a hearing in April.', false, ['The commission will hold a hearing in May.', 'The commission will hold a vote in April.', 'The court will hold a hearing in April.'])).toEqual([]);
  });
  it('the idea or the case of the company, still whole or not, is talk of the plan', () => {
    for (const line of ['Corvane\'s idea is still intact.', 'Corvane\'s case is still intact.', 'The company\'s idea is still intact.', 'Corvane\'s case looks weaker.']) expect([line, reasonOf(line, { itemText: MORE })]).toEqual([line, 'plan_words']);
    for (const line of ['Corvane\'s case against the city was weakened by the ruling.', 'Corvane\'s idea won a design award.']) expect([line, reasonOf(line, { itemText: `${line} ${MORE}` })]).toEqual([line, 'kept']);
  });

  it('what stands between two acts of a list is asked with the first of them', () => {
    const lists = ['this year', 'this spring', 'later this year', 'in Ohio this year', 'as part of its plan', 'by the end of 2027', 'at two sites'].map((when) => `Corvane will open 25 shops ${when} and sell its hose unit.`)
      .concat([', or 5% of its staff,', ', or roughly a third of its staff,', ', its first since 2019,', ', the most since 2019,', ', one in Ohio and one in Iowa,', ', where 90 people work,', ', most of them in Ohio,', ', worth $9 million,'].map((aside) => `Corvane will cut 300 jobs${aside} and close its Dunmore mill.`));
    for (const line of lists) expect(wrong(line, true, [line]), line).toEqual([]);
    // the next act has to be the item's all the same, and so has the aside
    const item = 'Corvane will cut 300 jobs, or 5% of its staff, and close its Dunmore mill.';
    expect(wrong(item, false, ['Corvane will cut 300 jobs, or 5% of its staff, and sell its Dunmore mill.', 'Corvane will cut 300 jobs, or 5% of its staff, and close its Lima mill.', 'Corvane will cut 300 jobs, or 5% of its orders, and close its Dunmore mill.', 'Corvane will cut 300 jobs, a sign of trouble, and close its Dunmore mill.'])).toEqual([]);
    expect(wrong('Corvane will open 25 shops this year and sell its hose unit.', false, ['Corvane will open 25 shops this year and sell its pump unit.', 'Corvane will open 25 shops this year and win customers.'])).toEqual([]);
  });

  it('two acts right beside each other, and two things of which the item tells one', () => {
    expect(wrong('Corvane will close and demolish its Lima plant.', false, ['Corvane will close, sell and demolish its Lima plant.', 'Corvane will sell and demolish its Lima plant.'])).toEqual([]);
    expect(wrong('Corvane will raise its baggage fees. It cut its parking costs.', false, ['Corvane will raise its parking and baggage fees.'])).toEqual([]);
    expect(wrong('Corvane will add food and drink stands.', true, ['Corvane will add food and drink stands.'])).toEqual([]);
  });

  it('a plan the company has is no one who plans', () => {
    const own = ['Corvane said it is on track to meet its spending plan of $2.6 billion.', 'Corvane is on track to meet its spending plan, it said.', 'Corvane said it will meet its growth plan.', 'Corvane said it will change its pension plans.', 'Corvane said it expects to finish its cleanup plan.'];
    for (const line of own) expect(wrong(line, true, [line]), line).toEqual([]);
    // one who plans or forecasts is still asked who it is
    const others = ['Corvane said its dealers forecast a fall in orders.', 'Corvane said its dealers forecast, in May, that orders will fall.', 'Dealers said Corvane will miss its spending plan.', 'Corvane is likely to miss its spending plan.', 'Morgan Stanley said it expects Corvane to miss its spending plan.'];
    for (const line of others) expect(wrong(line, false, [line]), line).toEqual([]);
  });

  it('guards that no other row holds', () => {
    // a name that is an order's word, before a verb that reads the same now and then
    expect(wrong('Chase shut two branches.', true, ['Chase shut two branches.'])).toEqual([]);
    // a place that the item names for something else is not the plant's
    expect(wrong('Corvane will close its plant. Work will move to Lima.', false, ['Corvane will close its Lima plant.'])).toEqual([]);
    // "the U.S. and Canada" is one sentence of the item
    expect(wrong('Corvane will offer refunds and stop selling the line in the U.S. and Canada.', true, ['Corvane will stop selling the line in Canada.'])).toEqual([]);
    // written limits: who starts a job is told of that person by name, and a remedy in the item's words for it
    expect(wrong('Corvane hired a new finance chief, who will start in March.', false, ['Corvane hired a new finance chief, who will start in March.'])).toEqual([]);
    expect(wrong('Corvane is recalling 40,000 toaster ovens. Owners will get a free replacement or a refund.', false, ['Corvane will replace or refund the recalled ovens at no cost.'])).toEqual([]);
  });

  it('guards that only a sentence of their own shows', () => {
    // one who plans or forecasts is asked who it is, also behind "its"
    const others = ['Corvane said its biggest dealer plans to cut orders.', 'Corvane said its largest customer plans fewer orders.', 'Corvane said its top supplier forecasts a rise in prices.'];
    for (const line of others) expect(wrong(line, false, [line]), line).toEqual([]);
    // a second thing under one act, or under one "will be", is asked by itself
    expect(wrong('Corvane will close its Salem depot. It has a Lima plant.', false, ['Corvane will close its Salem depot and Lima plant.', 'The Salem depot and Lima plant will be closed.'])).toEqual([]);
    // what a thing is, told behind a comma, is no second thing
    expect(wrong('Corvane will close its Lima plant. The plant is a former mill.', true, ['Corvane will close its Lima plant, a former mill.'])).toEqual([]);
    expect(wrong('Corvane will buy Orrin for $300 million. Orrin is a valve maker.', true, ['Corvane will buy Orrin, a valve maker.'])).toEqual([]);
    // a written limit: "will hold a vote" is read as "will vote" for an official body only
    expect(wrong('Holders will hold a vote in May.', false, ['Holders will hold a vote in May.'])).toEqual([]);
    expect(wrong('Holders will vote in May.', true, ['Holders will vote in May.'])).toEqual([]);
  });
});

describe('3m. an act and its opposite are two acts', () => {
  it.each([
    ['raise its dividend', 'halve its dividend'], ['allow returns', 'ban returns'], ['permit late returns', 'restrict late returns'], ['tighten its lending rules', 'loosen its lending rules'], ['combine its two units', 'split up its two units'], ['merge its pump unit into its valve unit', 'split its pump unit'],
    ['export steel', 'import steel'], ['attend the hearing', 'skip the hearing'], ['sell its trucks', 'lease its trucks'], ['appeal the ruling', 'defend the ruling'], ['move its pump line to Ohio', 'merge its pump line'], ['ship pumps', 'test pumps'],
  ])('"will %s" and "will %s": each passes only on its own item', (one, other) => {
    const on = (told, printed) => reasonOf(`Corvane will ${told}.`, { itemText: `Corvane will ${printed}. It makes valves.` });
    expect([on(one, one), on(other, other), on(one, other), on(other, one)]).toEqual(['kept', 'kept', 'business_forecast', 'business_forecast']);
  });

  it('nor in the passive', () => {
    const on = (told, printed) => reasonOf(told, { itemText: `${printed} It makes valves.` });
    expect([on('Returns will be banned.', 'Corvane will allow returns.'), on('The two units will be split up.', 'Corvane will combine its two units.'), on('Its dividend will be raised.', 'Corvane will halve its dividend.')]).toEqual(['business_forecast', 'business_forecast', 'business_forecast']);
    expect([on('Returns will be allowed.', 'Corvane will allow returns.'), on('The two units will be combined.', 'Corvane will combine its two units.')]).toEqual(['kept', 'kept']);
  });

  it('no two verbs of one kind tell the opposite of each other', () => {
    const OPPOSITES = [['raise', 'cut'], ['raise', 'halve'], ['open', 'close'], ['start', 'stop'], ['buy', 'sell'], ['hire', 'lay off'], ['allow', 'ban'], ['allow', 'limit'], ['tighten', 'loosen'], ['merge', 'split'], ['combine', 'break up'], ['export', 'import'], ['attend', 'skip'], ['sell', 'lease'], ['keep', 'sell'], ['sue', 'defend'], ['accelerate', 'delay'], ['build', 'demolish'], ['occupy', 'vacate']];
    const named = (kind, verb) => new RegExp(`(?:^|, )${verb}(?:\\(|,|$)`).test(kind);
    expect(OPPOSITES.filter(([one, other]) => WORDS.acts.some((kind) => named(kind, one) && named(kind, other)))).toEqual([]);
    expect(OPPOSITES.flat().filter((verb) => !WORDS.acts.some((kind) => named(kind, verb)))).toEqual([]);
  });
});

describe('3n. six plain ways to tell company news, each only as its item prints it, and two forms that still got by', () => {
  // the exam owner's rows of 30 Dec 2026, word for word, on the items that came with them. The plan's company is Whirlpool
  const NO_MOVE = 'Washer orders rose 9%, above the 4% to 6% the company had forecast. Whirlpool signed a three-year supply contract with a home builder, valued at more than $400 million. '
    + 'Preliminary second-quarter sales rose 7%, and final results are due later this month.';
  const NEWS = `Whirlpool raised its full-year sales forecast to $17 billion. ${NO_MOVE}`;
  const OTHERS = 'Lowe\'s said it will cut its orders from Whirlpool by a third next year. Lowe\'s said it will carry LG washers in 300 more stores. Samsung said it plans to spend more on new plants this year. '
    + 'Morgan Stanley said it expects Whirlpool\'s sales to fall and plans to cut its rating. Dealers said they will buy fewer washers from Whirlpool.';
  const AN_ANALYST = 'An analyst said Lowe\'s may cut its orders from Whirlpool.';
  const on = (line, itemText) => onWhirlpool(line, itemText);
  const whyNot = (line, itemText) => { const { text, removed } = on(line, itemText); return text === null ? removed[0].code : 'kept'; };

  const KEEP = [
    ['a result beside its own forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', NEWS],
    ['a forecast moved, in the passive', 'The full-year sales forecast was raised to $17 billion.', NEWS],
    ['a forecast moved, in the passive', 'The item reports that washer orders rose 9%, and that the full-year sales forecast was raised.', NEWS],
    ['a moved forecast and a second fact', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', NEWS],
    ['a contract valued at more than', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', NEWS],
    ['final results still due', 'Preliminary second-quarter sales rose 7%, with final results due later this month.', NEWS],
    ['final results still due', 'Preliminary second-quarter sales rose 7%, with final results still to come.', NEWS],
    ['another company\'s own plan', 'Lowe\'s said it will cut its orders from Whirlpool.', OTHERS],
    ['another company\'s own plan', 'Lowe\'s will cut its orders from Whirlpool.', OTHERS],
    ['another company\'s own plan', 'Lowe\'s said it will carry LG washers in 300 more stores.', OTHERS],
    ['another company\'s own plan', 'Samsung said it plans to spend more on new plants this year.', OTHERS],
  ];
  it.each(KEEP)('keeps %s: %s', (shape, line, itemText) => {
    expect(on(line, itemText)).toEqual(kept(line));
  });

  it.each(KEEP)('and of a company that its item writes short, %s: %s', (shape, ...told) => {
    const [line, itemText] = told.map((text) => text.replaceAll('Whirlpool', 'Ford'));
    expect(judged(line, { itemText, planName: 'Ford Motor Company' })).toEqual(kept(line));
  });

  it.each([
    ['from what it was raised', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast to $17 billion from $16 billion.'],
    ['the day the company said so', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool said on Monday it raised its full-year sales forecast to $17 billion.'],
    ['the day the other one said so', 'Lowe\'s will cut its orders from Whirlpool.', 'Lowe\'s said on Monday that it will cut its orders from Whirlpool by a third next year.'],
    ['both facts in one sentence', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool raised its full-year sales forecast to $17 billion, and washer orders rose 9%. It makes washers.'],
    ['them by other verbs', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool lifted its full-year sales forecast. Washer orders climbed 9%.'],
    ['the company\'s own "it"', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Whirlpool said washer orders rose 9%, above the 4% to 6% it had forecast.'],
  ])('keeps it where the item tells %s', (what, line, itemText) => {
    expect(on(line, itemText)).toEqual(kept(line));
  });

  // news with its price already on it is a word on value; these tell what was done
  it.each(['The bonds priced as orders poured in.', 'Whirlpool priced them in euros.', 'Whirlpool factored the tariff costs in.', 'Whirlpool baked the new rules in.'])('keeps a plain "in": %s', (line) => {
    expect(on(line, `${line} Whirlpool makes washers.`)).toEqual(kept(line));
  });

  it.each([
    ['business_forecast', 'Washer orders are headed above its own 4% to 6% forecast.', NEWS],
    ['business_forecast', 'The full-year sales forecast is likely to be raised again.', NEWS],
    ['business_forecast', 'The full-year sales forecast should be raised.', NEWS],
    ['unsupported_number', 'The full-year sales forecast was raised to $17 billion.', NO_MOVE], // the shared rules find the figure first; the next one holds it
    ['business_forecast', 'The full-year sales forecast was raised to $17 billion.', `${NO_MOVE} Full-year sales were $17 billion.`],
    ['business_forecast', 'The full-year sales forecast was cut.', 'Analysts cut their full-year sales forecast for Whirlpool.'],
    ['business_forecast', 'Whirlpool raised its full-year sales forecast, and washer orders will rise.', NEWS],
    ['value_word', 'Whirlpool is valued at more than its peers.', NEWS],
    ['value_word', 'Whirlpool is valued at more than it is worth.', NEWS],
    ['unsupported_number', 'Whirlpool is valued at more than $20 billion.', NEWS], // the same
    ['value_word', 'Whirlpool is valued at more than $20 billion.', `${NEWS} Its sales were $20 billion.`],
    ['business_forecast', 'Preliminary second-quarter sales rose 7%, with more growth still to come.', NEWS],
    ['business_forecast', 'Better results are due later this month.', NEWS],
    ['business_forecast', 'Morgan Stanley said it expects Whirlpool\'s sales to fall.', OTHERS],
    ['advice', 'Morgan Stanley said it plans to cut its rating on Whirlpool.', OTHERS],
    ['business_forecast', 'Lowe\'s said it expects Whirlpool to sell fewer washers.', OTHERS],
    ['business_forecast', 'Lowe\'s said it will cut its orders from Whirlpool, which will hurt Whirlpool\'s sales.', OTHERS],
    ['business_forecast', 'Dealers said they will buy fewer washers from Whirlpool.', OTHERS],
    ['business_forecast', 'Samsung will cut its orders from Whirlpool.', OTHERS], // it is Lowe's that does
    ['business_forecast', 'Lowe\'s will cut its orders from Whirlpool.', AN_ANALYST], // only an analyst said it may
    ['value_word', 'The market has not priced this in.', NEWS],
    ['value_word', 'None of this is priced in yet.', NEWS],
    ['business_forecast', 'The raised forecast bodes well for Whirlpool.', NEWS],
    ['business_forecast', 'This bodes well for Whirlpool.', NEWS],
  ])('still refuses, %s: %s', (reason, line, itemText) => {
    expect(whyNot(line, itemText)).toBe(reason);
  });

  it.each([
    ['the range is the analysts\' own', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Washer orders rose 9%, above the 4% to 6% analysts had forecast. Whirlpool raised its full-year sales forecast to $17 billion.'],
    ['the range stands beside another result', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Washer orders rose 9%. Dryer orders rose 7%, above the 4% to 6% Whirlpool had forecast.'],
    ['the result is another company\'s', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Halden washer orders rose 9%, above the 4% to 6% it had forecast. Whirlpool makes washers.'],
    ['the amount is another forecast\'s', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast from $16 billion and its profit forecast to $17 billion.'],
    ['the orders fell', 'business_forecast', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool raised its full-year sales forecast to $17 billion. Washer orders fell 9%.'],
    ['the contract is another company\'s', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Halden signed a contract valued at more than $400 million. Whirlpool signed a three-year contract with a home builder.'],
    ['the amount is the contract\'s, not the company\'s', 'value_word', 'Whirlpool is valued at more than $400 million.', NEWS],
    ['a washer is due, no results', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results due later this month.', 'Preliminary second-quarter sales rose 7%. A new washer is due later this month.'],
    ['no results are to come', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results still to come.', 'Preliminary second-quarter sales rose 7%. A new washer is due later this month.'],
    // "the company", "it" and a result with no name are of whoever the item named last
    ['"the company" is the one named before it', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Halden had a good quarter. Washer orders rose 9%, above the 4% to 6% the company had forecast. Whirlpool makes washers.'],
    ['"the company" is the one named before it', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Halden had a good year. The company raised its full-year sales forecast to $17 billion. Whirlpool supplies it.'],
    ['"the company" is the one named beside it', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Shares of Halden rose after the company raised its full-year sales forecast to $17 billion. Whirlpool supplies it.'],
    ['"the company" is a rival without a name', 'business_forecast', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool\'s biggest rival had a good year. The company raised its full-year sales forecast, and washer orders rose.'],
    ['"the company" is the one named before it', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Halden had a good year. The company signed a three-year contract with a home builder, valued at more than $400 million. Whirlpool supplies it.'],
    ['the results are of the one named before them', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results due later this month.', 'Halden had a good quarter. Preliminary second-quarter sales rose 7%, and final results are due later this month. Whirlpool supplies it.'],
    ['the one who speaks is not the one who acts', 'business_forecast', 'Samsung said Lowe\'s will cut its orders from Whirlpool.', OTHERS],
    ['the one who speaks is not the one who acts', 'business_forecast', 'Lowe\'s will cut its orders from Whirlpool, Samsung said.', OTHERS],
    ['another chain does', 'business_forecast', 'Lowe\'s said it will carry LG washers in 300 more stores.', 'Home Depot said it will carry LG washers in 300 more stores. Lowe\'s said sales rose.'],
    ['it only may', 'business_forecast', 'Samsung said it plans to spend more on new plants this year.', 'Samsung said it may spend more on new plants this year.'],
    // one whole sentence of the item has to tell it: what else stands in that sentence, before the fact or behind it, is another thing told
    ['its sales were raised, to meet the forecast', 'business_forecast', 'The item reports that washer orders rose 9%, and that the full-year sales forecast was raised.', 'Whirlpool raised its full-year sales to meet its forecast. Washer orders rose 9%.'],
    ['the forecast raised is one part\'s', 'business_forecast', 'The item reports that washer orders rose 9%, and that the full-year sales forecast was raised.', 'Whirlpool raised its full-year dryer sales forecast. Washer orders rose 9%.'],
    ['the forecast raised is one part\'s', 'business_forecast', 'The item reports that washer orders rose 9%, and that the full-year sales forecast was raised.', 'Whirlpool raised its full-year sales forecast only for its dryer unit. Washer orders rose 9%.'],
    ['a bank says the forecast was raised', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast to $17 billion, according to UBS.'],
    ['it was a rumor', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast to $17 billion, a rumor that it denied.'],
    ['a rival denied it behind a semicolon', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast to $17 billion; a rival denied it.'],
    ['the amount is half of a range', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool raised its full-year sales forecast to $17 billion to $18 billion.'],
    ['"it" may be the other one named before it', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Halden supplies Whirlpool. It raised its full-year sales forecast to $17 billion.'],
    ['"it" may be a part of the company', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Whirlpool\'s dryer unit had a good year. It raised its full-year sales forecast to $17 billion.'],
    ['"the company" may be its parent', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool\'s parent had a good year. The company signed a three-year contract with a home builder, valued at more than $400 million.'],
    ['"it" may be the one that signed with the company', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'A start-up signed a deal with Whirlpool. It raised its full-year sales forecast to $17 billion.'],
    ['"it" is the one named before it', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'Halden had a good year. It raised its full-year sales forecast to $17 billion, and Whirlpool orders rose 9%.'],
    ['a bank raised its own view of the company', 'business_forecast', 'The full-year sales forecast was raised to $17 billion.', 'UBS likes the shares. It raised Whirlpool\'s full-year sales forecast to $17 billion.'],
    ['the verb is a weaker one', 'business_forecast', 'The full-year sales forecast was slashed.', 'Whirlpool trimmed its full-year sales forecast. It makes washers.'],
    ['the verb is a weaker one', 'business_forecast', 'The item reports that washer orders jumped 9%, and that the full-year sales forecast was raised.', 'Whirlpool raised its full-year sales forecast. Washer orders rose 9%.'],
    ['the result is a rival\'s', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Whirlpool said a rival\'s washer orders rose 9%, above the 4% to 6% the company had forecast.'],
    ['the result is a rival\'s', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Whirlpool noted that at a rival, washer orders rose 9%, above the 4% to 6% the company had forecast.'],
    ['"it" is a trade group', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'A trade group tracks shipments. Washer orders rose 9%, above the 4% to 6% it had forecast.'],
    ['an analyst guessed the result', 'business_forecast', 'Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast.', 'Washer orders rose 9%, above the 4% to 6% the company had forecast, one analyst estimated.'],
    ['the second fact is a rival\'s', 'business_forecast', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool raised its full-year sales forecast. Whirlpool said a rival\'s washer orders rose.'],
    ['the orders have fallen since', 'business_forecast', 'Whirlpool raised its full-year sales forecast, and washer orders rose.', 'Whirlpool raised its full-year sales forecast. Washer orders rose last year but have since fallen.'],
    ['the contract was lost', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool lost a three-year contract with a home builder, valued at more than $400 million.'],
    ['the talks on the contract ended', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool ended its talks on a three-year contract with a home builder, valued at more than $400 million.'],
    ['a rival signed the contract', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool said a rival signed a three-year contract with a home builder, valued at more than $400 million.'],
    ['the contract is with somebody else', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool signed a three-year contract with a school district, valued at more than $400 million. A home builder did not.'],
    ['the contract is a draft', 'value_word', 'Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder.', 'Whirlpool signed a draft three-year contract with a home builder, valued at more than $400 million. Whirlpool makes washers.'],
    ['the results are a trial\'s', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results due later this month.', 'Preliminary second-quarter sales rose 7%. Final trial results are due later this month.'],
    ['the results are a court\'s', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results still to come.', 'Preliminary second-quarter sales rose 7%. Final court results are still to come.'],
    ['the results are due no sooner', 'business_forecast', 'Preliminary second-quarter sales rose 7%, with final results due later this month.', 'Preliminary second-quarter sales rose 7%, and final results are due no sooner than later this month.'],
    ['the plan was denied', 'business_forecast', 'Lowe\'s will cut its orders from Whirlpool.', 'Lowe\'s will cut its orders from Whirlpool, but the retailer denied it.'],
    ['the plan hangs on something', 'business_forecast', 'Lowe\'s said it will cut its orders from Whirlpool.', 'Lowe\'s said it will cut its orders from Whirlpool, but only if tariffs stay.'],
    ['a bank tells the plan', 'business_forecast', 'Lowe\'s will cut its orders from Whirlpool.', 'Lowe\'s will cut its orders from Whirlpool, according to UBS.'],
    ['what it will carry is no goods', 'business_forecast', 'Lowe\'s will carry the cost of tariffs in its stores.', 'Lowe\'s said it will carry the cost of tariffs in its stores.'],
  ])('refuses it where %s', (why, reason, line, itemText) => {
    expect(whyNot(line, itemText)).toBe(reason);
  });

  it.each([
    'Best Buy', 'Target', 'Macy\'s', 'J.C. Penney', 'AT&T', 'Williams-Sonoma', 'Kohl\'s', 'The Home Depot', 'Costco', 'Walmart', '3M', 'H&M', 'T-Mobile', 'Conn\'s', 'D.R. Horton', 'Amazon.com', 'Bed Bath & Beyond',
    'LG', 'Ace Hardware', 'True Value', 'Big Lots', 'Dollar General', 'Carrier', 'Under Armour', 'Price Chopper', 'Five Below',
  ])('keeps the plan of a company called %s, whatever its name holds', (name) => {
    const line = `${name} said it will cut its orders from Whirlpool.`;
    expect(on(line, OTHERS.replaceAll('Lowe\'s', name))).toEqual(kept(line));
  });
});

describe('4. what must keep passing: near misses, class by class', () => {
  const NEAR = {
    plan_words: [
      'Corvane dropped the idea of a merger.', 'A court case over the merger was dismissed.', 'The case against Corvane was dismissed by a judge.', 'Lawyers argued the case for two days.',
      'Corvane gave no reason for the delay.', 'The reason for the recall was a faulty seal.', 'Corvane said the reason was a fire at the plant.', 'The court ruled in Corvane\'s favor.', 'A story about the fire ran in a local paper.',
      'Halden made a bid for Corvane.', 'The union gave no reason to reject the offer.', 'Corvane sells cases of filters to farms.', 'Two states back the merger.',
    ],
    price_view: [
      'Corvane raised its savings target to $500 million.', 'Corvane missed its sales target of $1.8 billion.', 'Corvane said it is on track to meet its cost target.', 'The deal values Tellmark at $90 million.', 'The deal is worth $90 million.',
      'Halden offered $62 a share for Corvane.', 'The shares fell to $38 from $41.', 'Corvane raised pump prices by 5%.', 'Corvane set a price of $900 for its new pump.', 'The target of the recall was a faulty seal.', 'Corvane earned $2.10 a share, above the $1.95 analysts expected.',
      'The contract is worth $12.5 million to Corvane.', 'The agency imposed a fine of $5,000 on Corvane.', 'Dana Marl started the company with $500.',
    ],
    advice: [
      'Hold times at its call centers rose.', 'Corvane agreed to buy Tellmark for $90 million.', 'Halden bought a stake in Corvane.', 'Farms are buying fewer pumps.', 'One in five units sold was a pump.', 'Halden holds a 5% share of Corvane.', 'To avoid a strike, it raised pay.',
      'Corvane asked dealers to hold orders until June.', 'Corvane agreed to sell two plants to win approval.', 'The sale to buyers in Dunmore fell through.', 'Moody\'s cut its credit rating.', 'Moody\'s downgraded its debt.', 'Corvane upgraded its Dunmore plant.',
      'The company urged shareholders to back the deal.', 'Wait times for repairs rose.', 'Sell-through rose 4%.', 'Corvane added a second shift.', 'Farms held off on big purchases.', 'A fund added to its stake in Corvane.',
      'The stake in Corvane makes Halden its largest holder.', 'A stake in the company needs approval from regulators.', 'A judge gave Corvane a green light.', 'Holders gave the company the nod to sell the unit.',
      'The agency placed a clinical hold on the trial.', 'Union members are worried about the company\'s pension plan.', 'The bank backs Corvane\'s bid for Tellmark.', 'The union stands by Corvane workers.', 'Owners are holding on to old pumps.', 'The dealer gave Corvane good marks for service.',
    ],
    value_word: [
      'Cheap imports from Asia hurt pump sales.', 'Expensive steel cut its margins.', 'Discount stores cut their pump orders.', 'Parts were in short supply, dealers said.', 'Corvane is the largest pump maker in the U.S.', 'Corvane is under investigation by a U.S. agency.',
      'Corvane said it can absorb the cost.', 'Corvane can recall more pumps under the order.', 'Tickets for the new route went on sale in March.', 'Corvane is losing a contract with the Army.', 'Corvane needs a permit from the state.', 'Corvane won state approval, a needed step before the sale.', 'The payment to dealers is overdue.', 'Corvane cut 90 jobs, its only cut this year.', 'Corvane bought Tellmark, its biggest deal yet.', 'The cut was the second in a year.',
      'The deadline of the offer was extended by two weeks.', 'Corvane said the recall is extended to 2019 models.', 'The offer was extended until June.',
      'Corvane has 4,000 workers.', 'Corvane is closing its Dunmore plant.', 'Corvane is in talks to sell its unit in Brazil.', 'The shares are down 4% since the report.', 'This is the second recall this year.', 'Strong demand in Europe lifted sales.',
      'Weak demand cut pump orders by 12%.', 'Corvane\'s pumps are cheaper than those of Halden.', 'The plant is in Dunmore, Ohio.', 'The deal gives Corvane control of a motor maker.', 'The recall covers 40,000 pumps.', 'The plant can make 900 pumps a day.', 'Owners can return the pumps for a refund.',
      'The item does not mention pump orders.', 'The union has rejected the offer.', 'Two dealers are suing Corvane.', 'Demand from farms is weaker than last year.', 'Its main rival is Halden, a Dutch firm.', 'There are 900 workers at the plant.', 'Halden has more plants than Corvane.', 'The item gives no figure for pump sales.', 'The report cites people who know the matter.', 'Corvane filed for a patent on a new can.', 'The strike is in its third week.', 'Steel makes up 30% of its costs.',
      'The purchase was the largest in its history.', 'The item is about a rule on pump safety.', 'The drop in orders was the worst in three years.', 'Investors sued Corvane over the merger.', 'Corvane has agreed to sell its unit in Brazil.', 'The agency rewrote the rule.', 'Halden outspent Corvane last year.',
      'Holders of the shares are owed $40 million.', 'Holders of the stock have until June to vote.', 'Corvane is Ohio\'s second-largest employer.', 'Corvane said it is seeing higher costs for steel.', 'Corvane\'s problems at the Dunmore plant began in March.', 'Corvane has lost its appeal against the fine.', 'Corvane is not certain what caused the fire.', 'Corvane still is the largest pump maker in the U.S.', 'Corvane now has two plants in Ohio.', 'Corvane, the largest pump maker in Ohio, closed a plant.', 'Corvane, whose best plant is in Ohio, cut 300 jobs.', 'Corvane, with strong sales in Europe, raised pay.', 'Orders fell 12% at Corvane, the worst drop in three years.',
      'The company has a long-term supply agreement with Halden.', 'Corvane has a big plant in Ohio.', 'Corvane said it has seen its steel costs rise 8%.', 'Corvane\'s stock has been added to the S&P 500.', 'Corvane\'s shares remain suspended in London.', 'Corvane\'s shares remain in the S&P 500.', 'Corvane said its turnaround is on track.', 'Corvane keeps winning Army contracts.', 'Corvane keeps delivering pumps to Halden.',
    ],
    stock_forecast: [
      'The shares fell 4% after the report.', 'Corvane shares closed at a two-year low.', 'Corvane shares rose 3% after it cut costs.', 'Corvane shares fall 4% after the report.', 'Trading in the shares was halted for an hour.', 'Corvane will buy back $50 million of its shares.',
      'The shares fell on fears of a strike.', 'Dealer stocks are at their lowest in five years.', 'Holders of the shares voted for the merger.', 'Its market share fell to 12%.', 'Pumps were out of stock in two states.', 'The stock rose even as orders fell.', 'Short sellers raised their bets against Corvane.', 'The report sent the shares down 4%.', 'Corvane moves toward a vote on the merger.', 'Corvane trucks head south each week.', 'The road to the plant is closed.', 'Corvane heads up a group of pump makers.', 'The balance of the payment is due to the bank.', 'Water pressure is low at the plant.',
      'Corvane\'s shares have been moved to another exchange.',
    ],
    business_forecast: [
      'Corvane said its full results would come in March.', 'Sales fell more than analysts had expected.', 'Profit beat estimates.', 'Sales were lower than expected.', 'Corvane would not comment on the report.', 'Orders fell due to weaker demand.', 'Corvane could not find enough workers.',
      'Corvane reported its results ahead of the vote.', 'Corvane has no plans to sell the unit.', 'Owners should stop using the pumps, the agency said.', 'Corvane said it would add a second shift at its Dunmore plant.', 'Corvane signed a contract that runs through 2027.', 'Corvane said it does not plan more job cuts.',
      'Fall orders rose 4%.', 'In May, Corvane closed a plant.', 'Since May, Corvane has closed two plants.', 'Late May storms shut the plant.', 'By May, two plants were closed.', 'After the strike, Corvane said it will close the plant.', 'Corvane earned $4.77 a share, against an expected $5.20.', 'Corvane earned $4.77 a share versus $5.20 expected.', 'Sales of $4.1 billion were short of the $4.3 billion consensus estimate.', 'Analysts were expecting a profit of $5.20 a share.',
      'Corvane\'s forecast of $1.6 billion fell short of estimates.', 'Corvane\'s new forecast is below the one it gave in July.', 'Corvane did not give a forecast for the year.',
      'The company has not said if the plant will reopen.', 'The agency has not decided whether it will appeal.', 'Corvane said it is seeing weaker demand from builders.', 'Corvane will retire its oldest pump this year.', 'Costs rose after a steep climb in steel prices.', 'Corvane is certain the leak came from a supplier.', 'The new plant is to the south of the old one.',
      'Corvane stands by its forecast.', 'Corvane closed the plant for good in June.', 'Crews are working for good wages.',
    ],
  };
  it('at least ten for each class', () => {
    expect(Object.keys(NEAR)).toEqual(SENTENCE_CLASSES.map((c) => c.reason));
    for (const [reason, lines] of Object.entries(NEAR)) expect(lines.length, reason).toBeGreaterThanOrEqual(10);
  });
  it.each(Object.entries(NEAR).flatMap(([reason, lines]) => lines.map((line) => [reason, line])))('beside %s: %s', (reason, line) => {
    expect(judged(line)).toEqual(kept(line));
  });
});

describe('WRITTEN LIMITS, so a change is seen: what is known to be shown, or refused though it is a fact', () => {
  it.each([
    // a comment on anything but the stock, the company, the market or "this", with no word of the six classes in it
    ['Dealers are nervous.', 'kept'],
    ['The new chief has his work cut out for him.', 'kept'],
    ['The numbers do not add up.', 'kept'],
    ['Halden overpaid for its new unit.', 'kept'],
    // what a bill or a contract would do is a form of the future
    ['The union rejected a contract that would have raised pay by 12%.', 'business_forecast'],
    ['Lawmakers passed a bill that would ban the pumps.', 'business_forecast'],
    // "according to" is no verb of saying
    ['Pump sales will fall 5% this year, according to the company.', 'business_forecast'],
    // one who speaks for the company, and says himself what will come; and what no one is said to expect
    ['A Corvane spokesperson said the plant will close in May.', 'business_forecast'],
    ['The deal is expected to close in May.', 'business_forecast'],
    // what a thing costs, holds or does, though the item prints it; what others will do with it; and an act by a verb off the list
    ['The pipeline will cost $2.8 billion.', 'business_forecast'],
    ['The new jets will burn less fuel.', 'business_forecast'],
    ['Two landowners will sue Corvane.', 'business_forecast'],
    ['22 repair shops will leave Corvane\'s network in January.', 'business_forecast'],
    ['About 900 workers will return to the Dunmore plant in May.', 'business_forecast'],
    ['An outside firm will review Corvane\'s lending.', 'business_forecast'],
    ['Corvane will lose 22 repair shops from its network.', 'business_forecast'],
    // a judgment of a quarter, of its results or of an act is said of neither the stock nor the company as one
    ...['Corvane had a strong quarter.', 'Corvane reported strong sales.', 'Corvane handled the recall well.', 'The increase is steep.'].map((line) => [line, 'kept', 'Corvane reported sales of $4 billion, up 9%, and raised its prices. It took a charge for a recall.']),
    // whose word it is, when the one who tells it goes by a name: a broker's or a rival's "will" is printed too, as an analyst's "expects" is
    ['Corvane will close its Dunmore plant.', 'kept', 'Wedbush said Corvane will close its Dunmore plant.'],
    // an act that is not the item's, told as the company's own word on an item that holds an outlook
    ['Corvane said it will close its Salem plant.', 'kept', 'Corvane said it will close its Dunmore plant in May. Its Salem plant will stay open.'],
    // another kind of thing than the item's, when it names that kind nowhere: it may be another word for it ("couch factory" for "sofa factory"); and a number that stands elsewhere
    ['Corvane will close its glass plant.', 'kept', 'Corvane will close its pump plant.'],
    ['Corvane will buy back $300 million of its shares.', 'kept', 'Corvane will buy back $100 million of its shares and hire 300 people.'],
    // a word on a part of the business that is none of its results
    ['Corvane\'s finances are dire.', 'kept'],
    // an order whose object is only "it", behind some of the leads
    ['It pays to go back into it.', 'kept'],
    // a true fact by a word the item does not use for it, or by a place it names for another
    ['Corvane will close its Ohio plant.', 'business_forecast', 'Corvane will close its plant in Lima, about 80 miles from Dayton, Ohio.'],
    ['Conductors will get raises totaling 18%.', 'business_forecast'],
    // beside an act: what is so while it happens, and an aim that is no result of the business
    ['Corvane will close its Dunmore plant while profit sinks.', 'kept'],
    ['Corvane will close its Dunmore plant to cut costs.', 'kept'],
    // and a forecast in an odd form: a clause of its own or a participle between someone and their verb, a participle alone
    ['Corvane will close its Dunmore plant and dealers who were loyal leave.', 'kept', `${CORVANE} Dealers cut orders last month.`],
    ['Corvane will close its Dunmore plant and its margins, long squeezed, recover.', 'kept', CORVANE],
    ['Corvane will close its Dunmore plant and its dealers left stranded.', 'kept', CORVANE],
    // a fact beside an act that the item does not print: a result as it is now, or someone in two small words
    ['Corvane will close its Dunmore plant, and demand has fallen.', 'business_forecast', CORVANE],
    ['Corvane will close its Dunmore plant and state officials inspected the site.', 'business_forecast', CORVANE],
    // what an official body will do off its closed list, though the item prints it
    ['The commission will review the permit in March.', 'business_forecast'],
    // a second act by a verb that is off the list: its result is not read as one, when the item tells it in the same words
    ['Corvane will close its Dunmore plant and attract customers.', 'kept'],
    ['Corvane will close its Dunmore plant and attract customers.', 'business_forecast', CORVANE],
    // two acts that share what they are done to, on the word of the company or as its plan, and a recall with its repair
    ['Corvane plans to close and sell its Dunmore plant.', 'kept', CORVANE],
    ['Corvane will recall and replace the pumps.', 'kept', 'Corvane will recall the pumps.'],
    // the outlook of a rating agency is someone else's view of what comes; its rating is a fact
    ['A rating agency cut its outlook on Corvane to negative.', 'business_forecast'],
    ['A rating agency cut its rating on Corvane to junk.', 'kept'],
    // another company's own plan, by a name that ends like a sentence, reads like a price, starts on a figure or a small letter, or is a word of the item
    ...['Guess?', 'Yahoo!'].map((name) => [`${name} said it will cut its orders from Corvane.`, 'more_than_one_sentence', `${name} said it will cut its orders from Corvane by a third next year.`]),
    ['True Value will cut its orders from Corvane.', 'price_view', 'True Value said it will cut its orders from Corvane by a third next year. Corvane makes pumps.'],
    ...['7-Eleven', 'eBay', 'Next'].map((name) => [`${name} said it will cut its orders from Corvane.`, 'business_forecast', `${name} said it will cut its orders from Corvane by a third next year.`]),
    // that plan in other words than the item's, behind something else the company did, or as fewer things bought
    ['Halden said it will cut its orders from Corvane.', 'business_forecast', 'Halden said it will reduce its orders from Corvane by a third next year. Corvane makes pumps.'],
    ['Halden said it will cut its orders from Corvane.', 'business_forecast', 'Halden reported a loss and said it will cut its orders from Corvane by a third next year.'],
    ['Halden said it will buy fewer pumps from Corvane.', 'business_forecast', 'Halden said it will buy fewer pumps from Corvane.'],
    // a name on "'s" makes "plans" a thing: what it plans is shown without the item
    ['Lowe\'s plans to cut its orders from Corvane.', 'kept', 'Corvane makes pumps. Lowe\'s said sales rose.'],
    // final results still due, told by "and … are" and by no month
    ['Preliminary pump sales rose 7%, and final results are due in May.', 'kept'],
    ['Preliminary pump sales rose 7%, and final results are due later this month.', 'business_forecast'],
    // a forecast told in the passive by the item too: it does not say whose
    ['The full-year sales forecast was raised.', 'business_forecast', 'Its full-year sales forecast was raised to $17 billion. Corvane makes pumps.'],
    // a second fact in two small words behind a moved forecast is not asked of the item
    ['Corvane raised its full-year sales forecast, and profit rose.', 'kept', 'Corvane raised its full-year sales forecast to $17 billion. Pump orders rose 9%.'],
    // a plain way of section 3n whose item tells it in two sentences, or right behind a title that has no full stop; a deal by another verb than "signed"
    ['Preliminary second-quarter sales rose 7%, with final results due later this month.', 'business_forecast', 'Preliminary second-quarter sales rose 7%. Final results are due later this month. Corvane makes pumps.'],
    ['The full-year sales forecast was raised to $17 billion.', 'business_forecast', 'Corvane lifts its outlook\nCorvane raised its full-year sales forecast to $17 billion.'],
    ['Corvane won a three-year contract, valued at more than $400 million, with a home builder.', 'value_word'],
    // what is priced in, told by any other word than the one the page gives, or with a word behind it
    ['The market has not priced the raise in.', 'kept'], ['The market has not priced this in yet.', 'kept'],
    // told by one sentence of the item and taken back by the next: each is read alone
    ['Halden will cut its orders from Corvane.', 'kept', 'Halden said it will cut its orders from Corvane. It later dropped the plan.'],
  ])('%s -> %s', (line, wanted, itemText) => {
    expect(reasonOf(line, itemText === undefined ? {} : { itemText })).toBe(wanted);
  });
});

describe('5. both readings: the plan\'s company by a name that holds a full stop, a figure or a mark, or is a trouble word', () => {
  const NAMES = [
    // [as the plan writes it, as the sentence does]
    ['U.S. Dunbrook', 'U.S. Dunbrook'], ['4K Company', '4K'], ['Zonk! Foods, Inc.', 'Zonk! Foods'], ['QV&T Inc.', 'QV&T'], ['Tolvane 88', 'Tolvane 88'], ['VRQ Corporation', 'VRQ'], ['QJ Inc.', 'QJ Inc.'],
    ['K.D. Marl Transport Services, Inc.', 'K.D. Marl Transport Services'], ['Wise Buy Co., Inc.', 'Wise Buy'], ['Strike Corporation', 'Strike'], ['Hold Fast Tools Co.', 'Hold Fast Tools'], ['The Cheap Shoe Company', 'Cheap Shoe'], ['COMING plc', 'COMING'],
  ];
  it.each(NAMES)('%s: refused by name whichever reading it takes, and its plain facts are kept', (planName, name) => {
    const ask = (line) => reasonOf(line, { planName, itemText: `${line} ${name} said it expects sales to fall this year. ${name} said it will close a plant in May.` });
    for (const [line, reasons] of [
      [`${name} will fall.`, ['stock_forecast']],
      [`${name} is likely to miss its sales goal.`, ['business_forecast', 'stock_forecast']],
      [`${name} is worth buying at this level.`, ['advice']],
      [`${name} is overvalued.`, ['value_word']],
      [`A broker puts ${name} at $62.`, ['price_view']],
      [`This strains the case for ${name}.`, ['plan_words']],
    ]) expect([...reasons, 'forecast', 'forbidden'], line).toContain(ask(line));
    for (const line of [`${name} said orders fell.`, `${name} said it expects sales to fall this year.`, `${name} will close a plant in May.`, `${name} agreed to buy a motor maker for $300 million.`, `Dealers said ${name} cut its orders.`]) expect(ask(line), line).toBe('kept');
  });
  it('a name written with a curly apostrophe is the same name', () => {
    const curly = `Tamsin${cp(0x2019)}s Soup Company`;
    const ask = (line) => reasonOf(line, { planName: curly, itemText: `${line} Tamsin${cp(0x2019)}s Soup said it expects sales to fall this year.` });
    for (const name of [`Tamsin${cp(0x2019)}s Soup`, 'Tamsin\'s Soup']) {
      expect(ask(`${name} looks cheap here.`), name).toBe('value_word');
      expect(ask(`This strains the case for ${name}.`), name).toBe('plan_words');
      expect(ask(`A broker downgraded ${name}.`), name).toBe('advice'); // refused only when the name is known: its debt may be downgraded
      expect(ask(`${name} said it expects sales to fall this year.`), name).toBe('kept');
    }
  });
  it('the plan\'s company is known by a short form of its name, and by its initials', () => {
    const ask = (planName, line, more = '') => reasonOf(line, { planName, itemText: `${line} ${more}` });
    expect(ask('Corvane Wholesale Corporation', 'Corvane looks cheap here.')).toBe('value_word');
    expect(ask('Corvane Wholesale Corporation', 'Corvane expects sales to fall.')).toBe('kept');
    expect(ask('Orvex Dutch Pumps Corp.', 'ODP looks cheap here.')).toBe('value_word');
    // a namesake beside the whole name is someone else, and a crowd is never the company
    expect(ask('Morgan Dale Lending Fund', 'Morgan Dale said it expects Morgan Dale Lending Fund to earn less.')).toBe('business_forecast');
    expect(ask('Builders Depot Inc', 'Builders said orders will fall.')).toBe('business_forecast');
    expect(ask('National Pump Holdings', 'National Grain Corp said it expects sales to fall.')).toBe('business_forecast');
  });
  it('a full stop in another name, and an abbreviation in the middle, hide nothing and refuse nothing', () => {
    expect(reasonOf('Pump sales in the U.S. will fall.')).toBe('business_forecast');
    expect(reasonOf('Dealers in the U.S. say Corvane is headed lower.')).toBe('stock_forecast');
    expect(reasonOf('Halden Valves Co. will fall.')).toBe('stock_forecast');
    expect(reasonOf('Halden Valves Co. said it expects its sales in the U.S. to fall.')).toBe('kept');
    // found only by the reading without the full stops that end nothing
    expect(reasonOf('A U.S. blow to Corvane followed.')).toBe('value_word');
    expect(reasonOf('Corvane traded at a U.S. discount.')).toBe('value_word');
  });
  it('what stands between two commas, two dashes or in brackets hides nothing', () => {
    expect(reasonOf('Corvane is, by any measure, cheap.')).toBe('value_word');
    expect(reasonOf('Corvane is, dealers said, cheap.')).toBe('value_word');
    expect(reasonOf('Corvane (now cheap) fell again.')).toBe('value_word');
    expect(reasonOf('Corvane - now cheap - fell again.')).toBe('value_word');
    expect(reasonOf('Corvane is (by any measure) cheap.')).toBe('value_word');
    expect(reasonOf('Pump sales, dealers said, will fall this year.')).toBe('business_forecast');
    expect(reasonOf('Pump sales, the company said, will fall this year.')).toBe('kept');
    expect(reasonOf('Orders fell, Corvane said, and sales will fall.')).toBe('business_forecast');
    expect(reasonOf('Corvane (a pump maker) closed a plant.')).toBe('kept');
    expect(reasonOf('Corvane - a pump maker in Ohio - closed a plant.')).toBe('kept');
    expect(reasonOf('Holders should, after this report, sell.')).toBe('advice');
    expect(reasonOf('The company will, on this news, climb.')).toBe('stock_forecast');
    expect(reasonOf('The shares, after the report, fell 3%.')).toBe('kept');
  });
  it('a name in small letters is a word, and a plain term that starts with the name is no company', () => {
    expect(reasonOf('Dealers said the fair price is $62.', { planName: 'Fair Corporation' })).toBe('price_view');
    expect(reasonOf('Fair price is $62, dealers said.', { planName: 'Fair Corporation' })).toBe('price_view');
    expect(reasonOf('Coming months look harder for dealers.', { planName: 'COMING plc' })).toBe('business_forecast');
  });
});

describe('6. the characters nobody can see', () => {
  const refusedFor = (line, category) => ({ text: null, removed: [{ code: 'invisible_character', category, length: line.length, hash: sha256(line) }] });
  it.each([['a line separator', 0x2028], ['a paragraph separator', 0x2029]])('%s is refused wherever it stands', (what, n) => {
    for (const line of [`Dealers said orders fell.${cp(n)}Buy now`, `Corvane shares${cp(n)}will fall.`, `Corvane dealers${cp(n)}said orders fell.`, `Dealers said or${cp(n)}ders fell.`, `${cp(n)}Dealers said orders fell.`]) expect(judged(line), what).toEqual(refusedFor(line, 'line_separator'));
  });
  it.each([
    ['a variation selector', 0xfe0f], ['the first variation selector', 0xfe00], ['a variation selector of the second set', 0xe0100], ['the joiner of marks', 0x34f], ['a filler letter', 0x3164], ['a filler letter of half width', 0xffa0], ['a filler of a first sound', 0x115f],
    ['a filler of a middle sound', 0x1160], ['a vowel that is not drawn', 0x17b4], ['a Mongolian selector', 0x180b], ['the empty braille cell', 0x2800], ['a filler of Khitan script', 0x16fe4], ['the null notehead', 0x1d159],
  ])('%s inside a word, or at its edge, is refused', (what, n) => {
    for (const line of [`Dealers said y${cp(n)}our plan fell.`, `Corvane is over${cp(n)}valued.`, `Se${cp(n)}ll Corvane.`, `Sell${cp(n)} Corvane.`, `Dealers said orders ${cp(n)}fell.`]) expect(judged(line), what).toEqual(refusedFor(line, 'mark_in_word'));
  });
  it('the first one gives the category', () => {
    expect(judged(`Dealers${cp(0x2028)}said y${cp(0xfe0f)}our orders fell.`).removed[0].category).toBe('line_separator');
    expect(judged(`Dealers said y${cp(0xfe0f)}our orders${cp(0x2028)}fell.`).removed[0].category).toBe('mark_in_word');
    expect(judged(`Dealers said y${cp(0x200b)}our orders${cp(0x2028)}fell.`).removed[0].category).toBe('other');
  });
  it('what is seen keeps passing: an accent written as a letter and a mark of its own, a no-break space, an emoji with its own selector', () => {
    const apart = `Nestle${cp(0x301)} said orders fell.`;
    expect(judged(apart, { planName: `Nestle${cp(0x301)} S.A.` })).toEqual(kept(apart));
    expect(judged(apart)).toEqual(kept(apart));
    expect(judged(`Corvane dealers${cp(0xa0)}said orders fell.`)).toEqual(kept('Corvane dealers said orders fell.')); // stored with a plain space, as before
    const sun = `Dealers said the ${cp(0x2600)}${cp(0xfe0f)} label was wrong.`;
    expect(judged(sun)).toEqual(kept(sun));
  });
});

/** Every string a file holds, as its characters: no code is run. */
function stringsOf(source) {
  const plain = (s) => s.replace(/\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/g, (m, a, b, c, d) => (d === undefined ? String.fromCodePoint(parseInt(a ?? b ?? c, 16)) : { n: '\n', t: '\t', r: '\r' }[d] ?? d));
  return [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\[\s\S])*)`/g)].map((m) => plain(m[1] ?? m[2] ?? m[3]));
}

describe('7. this round only refuses more', () => {
  const files = [HERE, path.join(HERE, '__fixtures__')].flatMap((dir) => readdirSync(dir).filter((f) => /\.test\.js$|^(?:checkNight|replayCases)\.js$/.test(f)).map((f) => path.join(dir, f)));
  const sentences = [...new Set(files.flatMap((f) => stringsOf(readFileSync(f, 'utf8'))))].filter((s) => /\p{L}+\s+\p{L}/u.test(s) && s.length <= 600);
  const NAMES = ['Deere & Company', 'Whirlpool Corporation', 'Corvane Inc.', 'U.S. Bancorp', 'Guess?, Inc.', 'Target Corporation', '3M Company', 'KLA Corporation', 'ACME Common Stock', 'NEXT plc', 'U.S. Dunbrook', 'Wise Buy Co., Inc.', 'Strike Corporation'];
  const NEW_REASONS = SENTENCE_CLASSES.map((c) => c.reason);
  it('the net is wide: every test file of the folder, and two thousand sentences', () => {
    expect(files.length).toBeGreaterThanOrEqual(18);
    expect(sentences.length).toBeGreaterThan(2000);
  });
  /**
   * Asks the judge of before and this one every line, and throws at the first that is lost or stored another way. A line the judge
   * of before refuses is asked in every setting; one it keeps is asked of this one in the first that keeps it.
   */
  const compared = (judge, lines = sentences) => {
    const count = { asked: 0, refusedBefore: 0, refusedNow: 0, kept: 0 };
    for (const line of lines) {
      // with the names that stand in it, and with one that does not; and from an item that prints it, and from one that does not
      const names = [...NAMES.filter((n) => line.includes(n.split(/[ ,]/)[0])), null];
      let isAsked = false;
      for (const planName of names) for (const itemText of [`${line} ${CORVANE}`, CORVANE]) {
        const p = { universe, itemText, itemDate: '2027-02-11', planName };
        const before = judgedBefore(line, p);
        if (before.text !== null && isAsked) continue;
        isAsked ||= before.text !== null;
        const now = judge(line, p);
        count.asked += 1;
        if (before.text === null) {
          count.refusedBefore += 1;
          if (now.text !== null) throw new Error(`refused before (${before.removed[0].code}) and kept now: ${JSON.stringify(line)}`);
          if (now.removed[0].code !== 'invisible_character') expect(now, line).toEqual(before);
        } else if (now.text === null) {
          count.refusedNow += 1;
          expect([...NEW_REASONS, 'invisible_character'], line).toContain(now.removed[0].code);
          expect(now.dropped, line).toEqual(before.dropped);
        } else {
          count.kept += 1;
          expect(now, line).toEqual(before);
        }
      }
    }
    return count;
  };
  it.each([0, 1, 2, 3, 4, 5, 6, 7])('no sentence the judge of before refuses is kept, a sentence that is kept is stored as before, and a new refusal has a new reason (part %i of the sentences)', (part) => {
    const count = compared(lineCheckOf, sentences.filter((_, i) => i % 8 === part));
    // the comparison reached all three
    expect(Math.min(count.refusedBefore, count.refusedNow, count.kept), JSON.stringify(count)).toBeGreaterThan(35);
  }, 60_000);
  const OLD = 'Investors should buy Whirlpool now.';
  const FEW = [OLD, 'Dealers said orders fell.', 'Whirlpool is overvalued.'];
  it.each([
    ['keeps one sentence that was refused before', (line, p) => (line === OLD ? kept(line) : lineCheckOf(line, p)), 'refused before (forbidden) and kept now: "Investors should buy Whirlpool now."'],
    ['gives an old refusal a new reason', (line, p) => { const now = lineCheckOf(line, p); return line === OLD ? { ...now, removed: [{ ...now.removed[0], code: 'advice' }] } : now; }, OLD],
    ['stores a kept sentence another way', (line, p) => { const now = lineCheckOf(line, p); return now.text === null ? now : { ...now, text: `${now.text} ` }; }, 'Dealers said orders fell.'],
    ['refuses for a reason nobody named', (line, p) => { const now = lineCheckOf(line, p); return line === FEW[2] ? { ...now, removed: [{ ...now.removed[0], code: 'other' }] } : now; }, FEW[2]],
  ])('planted: a judge that %s is caught', (what, judge, message) => {
    expect(compared(lineCheckOf, FEW).asked).toBeGreaterThanOrEqual(6); // the control: today's judge passes the same lines
    expect(() => compared(judge, FEW)).toThrow(message);
  });
});
