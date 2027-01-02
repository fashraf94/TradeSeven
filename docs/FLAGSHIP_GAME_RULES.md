# The flagship game: the rules

Version 5, January 2, 2027. The rules of the mockup Flash approved on December 31, 2026 ("I want to build this"). Since January 1 the plans rest on chart patterns, as Flash asked after playing: bold on riskier patterns, safe with an eye on the sector and SPY, and a reason for each price. Since January 2 a real week that is over can be played as well, against three teams of the computer. The tests play the sample week: it ends 726 to 590. They play real weeks on made-up prices, because no price of the vendor's may lie in this repository, which is public.

A rule changes here, in the code and in a test, all in one commit. Rows marked **choice** were not visible in the mockup or not asked for. They were decided while writing the code and are Flash's to change.

## Where it is

| | |
|---|---|
| The rules on this page | `src/flagship/`, one file for each part below |
| The six coaches and their habits | `src/flagship/coaches.js` |
| One week against the computer, whichever week it is: the clock, the draft, what the agents think, the three other teams | `src/flagship/solo/` |
| The sample week: its stocks, prices and people, all made up | `src/flagship/sample/` |
| A real week that is over: which ones, its prices, what is worked out from them | `src/flagship/real/` |
| The screens | `src/components/Flagship/` |
| The one way in | `src/screens/LeagueScreen.jsx` |

To see it, open League with `?flagship=1` at the end of the web address. `&at=draft`, `&at=monday`, `&at=check` or `&at=wednesday` after it opens the week at that moment. It opens on the sample week, says so on every page, saves nothing and calls nobody. The first page also offers the real weeks that are over, and only when a player picks one are prices asked for. It opens only while the app shows League at all (`LEAGUE_HIDE_ENABLED` in `src/config/featureFlags.js` is off).

## The week

| Rule | |
|---|---|
| A group is four teams. A team is a player and their two agents, Shadow (research) and the coach. | |
| Every week starts with a new draft. The seven stocks a team drafts play every trading day of that week. | |
| Each team has one match a week. More points over the week wins. | |
| A week with a market holiday is played over four days. | **choice** |

## The two agents (`coaches.js`)

| Rule | |
|---|---|
| Shadow is the same for everybody. The coach is one of the app's six archetypes, under the app's own names. | |
| A coach pushes Measured, Standard or Aggressive, and carries two of its four habits. Both can change before every draft, and a change made during a week counts from the next one. | |
| Three coaches have two habits that never run together, as in the rest of the app. Picking one puts the other away. | |
| The player also equips one direction from Ideas. Shadow looks there first. | |

## The draft (`draft.js`)

| Rule | |
|---|---|
| Seven rounds, and the order turns around each round (a snake). A stock can be on one team in the group. | |
| The player picks in rounds 1, 3, 5 and 7, with 45 seconds a pick. The two agents pick in rounds 2, 4 and 6. | |
| When a player is away or the clock runs out, the team picks for them, the same way it picks in its own rounds. | |
| The team's pick: if both agents want the same stock they take it. If they split they take turns, Shadow first. | |
| A player's pick that was one agent's favorite counts as that agent's turn. | **choice** |

## Points (`plan.js`, scored by the app)

| Rule | |
|---|---|
| The app's own BaggerBomb points: 10 for every 1%, doubled for a Star and 1.5 times for a Core, plus the bombs (+15, +30, +50) and the busts (-10, -20, -35). The numbers live in `src/constants/baggerBombScoring.js` and are not repeated in the code. | |
| Bombs and busts are measured in a stock's **normal day**: how far it moves on an ordinary day, in percent. | |
| A stock's day counts from the last close. | |
| On its first day on a team (the draft's Monday, or the first bell after a signing) it counts from the opening price. Otherwise the best move every week would be to sign a stock that already jumped overnight. The league works this way today: a pick counts from its first open. | **choice** |
| Only what happens while the plan is running counts. | |
| A stock without a price on a day makes 0 points that day. | **choice** |
| A day runs from the opening bell to the official close. Prices before and after hours do nothing on their own; a stock that moved overnight opens there. | **choice** |

## A plan (`plan.js`)

Every stock plays by a plan. It lasts one day and gets new prices every morning. There are three kinds. Each rests on a pattern of the stock's own chart, and each of its two prices has a line of that chart as its reason.

| | What it rests on | Banks its points at | Gets out at |
|---|---|---|---|
| Safe | Help: the stock, its sector's fund and SPY all point up | 1 normal day up (BaggerBomb) | half a normal day down; a line of the chart can move that to anywhere from 0.3 to 0.65 |
| Balanced | A steady pattern, which goes along with a trend | 1.5 up (Double Bagger), or 1 when a line is in the way | 0.9 down, just before a Bust; from 0.65 to 0.95 with a line |
| Bold | A risky pattern, which runs ahead of a trend or goes against it | 2 up (TenBagger), or 1.5 when a line is in the way | 1.4 down, just before a Crash; from 1.05 to 1.45 with a line |

| Rule | |
|---|---|
| A plan ends at its bank price, at its get-out price, at the 2:00 PM check, or at the close. A safe one also ends when SPY or its sector's fund turns down. Once a plan has ended, the rest of the day counts for nothing. | |
| The player can change a plan at any moment, but not the one the two agents are arguing about at 2:00 PM. It counts from then on, on the next days too. If the price is already past the new price, the plan ends right away at the current one. A change after the plan has ended is about the next day. | |
| A player who picks what the coach wrote that morning gives the plan back: the next morning's is the coach's again. A stock that was signed keeps the plan it came with until the player changes it. | **choice** |
| Prices are whole cents, and the price on the screen is the price that decides: a stock whose price reads the same as its plan's price has reached it. | **choice** |
| A stock that opens past one of its plan's prices ends at the opening price. | **choice** |
| When one price bar touched both prices, the plan got out. A bar does not say which came first, so the careful reading wins. In the same way, a bar that touched a bust and the bank price had the bust first. | **choice** |

### The eight patterns (`patterns.js`)

Every morning the game reads each chart from the days that have closed, 55 of them. A pattern is a short list of checks, made one after the other. It is there when all of them hold. "Average" is the average closing price of so many days.

| Pattern | Kind | What has to hold |
|---|---|---|
| Pullback and Resume | Balanced | The 20-day average is over the 50-day one, and the 50-day one is higher than five days ago. In the last three days the stock dipped to its 20-day average. It closed back over it, by no more than twice its average range of 14 days. |
| Back Above Its Average | Balanced | It closed over its 50-day average, and the day before it was not over it. Over 20 days it did better than its sector's fund. |
| Steady Climb | Balanced | The 20-day average is over the 50-day one, and the stock closed over the 20-day one. The lowest price of the last five days is higher than that of the five days before. |
| Dip and Reclaim | Bold | On the last day it fell under its lowest price of the 20 days before, and closed back over it. At least 1.2 times as many shares as usual changed hands. |
| New High | Bold | In the last three days it closed over an old high, one that had stood for three days or more, and under no other price of the 20 days before. At least as many shares as usual changed hands that day. The stock is still at the old high or over it. |
| Bounce | Bold | It fell three normal days or more from its high of the last 20 days. In the last three days it made its lowest price of 20 days. It closed at least half a normal day over that low, and higher than the day before. |
| Knocking at Its High | Bold | Its highest price of 20 days has stood for more than three days, and it closed under it by half a normal day at most. The lowest price of the last five days is higher than that of the five days before. |
| All Three Up | Safe | The stock, its sector's fund and SPY each closed over their own 20-day average. |

Pullback and Resume, Back Above Its Average and Dip and Reclaim are the app's own, with the numbers it uses for a plan in Ideas. On 289,217 real mornings the two found the same ones. They are rare on any one morning, so the five simpler ones stand beside them; those five and their numbers are a **choice**. A pattern is a reason, never a promise.

### Which plan the coach writes (`coaches.js`, `patterns.js`)

| Coach | The patterns it looks for, the one it likes best first |
|---|---|
| Trend Follower | Pullback and Resume, New High, Steady Climb |
| Contrarian | Dip and Reclaim, Bounce |
| Diversifier | Back Above Its Average, All Three Up |
| Speculator | New High, Knocking at Its High, Bounce |
| Fundamental Investor | Pullback and Resume, Back Above Its Average |
| Capital Preserver | All Three Up, Steady Climb |

| Rule | |
|---|---|
| The push says which of the patterns on a chart the coach goes for. Measured takes the safest and never writes a bold plan. Aggressive takes the boldest and never writes a safe one. Standard takes the one the coach likes best, and writes a bold plan only for a pattern on its own list. | **choice** |
| Nothing there for it: the push alone decides, as in the mockup. Measured is Safe, Standard is Balanced, Aggressive is Bold, and the plan says that it has no pattern today. | |
| The player can pick any of the three, pattern or not. The game says which pattern each one would rest on. | |

### Why its two prices are where they are (`lines.js`)

| Rule | |
|---|---|
| A plan gets out a tenth of a normal day under a line that can hold the price up: the low of the last day, of the last three, five or 20 days, an old low that was lost and taken back, an old high that was broken, or the 20-day or 50-day average. Of those in its kind's range it takes the one nearest to its usual distance. | **choice** |
| No line in that range: the usual distance stands, and the plan names the line that was too far away or too close. | **choice** |
| A balanced or bold plan banks one bomb earlier when a line that can hold the price back lies between that bomb and its own. Such lines are the 20-day high, and an average that is above the start. | **choice** |
| Everything is counted from the plan's start, in normal days. A stock's first day counts from its opening price, so there the same lines can give other prices than the evening before. | |

### What a safe plan watches (`plan.js`)

| Rule | |
|---|---|
| SPY and the fund of the stock's sector. When one of them is down 0.7 of its own normal day from its last close, at the end of a half hour, the plan gets out at the next price. | **choice** |

### What real days do to such plans

Measured with this code on 79,864 real mornings: about 500 large US stocks, 2013 to 2018, counted from the last close, a normal day as the app measures it, the average of all those stocks in place of SPY and of the sector's fund. What a safe plan watches is not in it.

| | Mornings with a pattern for it | Reaches its bank price the next day | Gets out | Runs to the close |
|---|---|---|---|---|
| Safe | 45.9% | 11.6% | 43.7% | 44.7% |
| Balanced | 38.3% | 5.9% | 20.9% | 73.2% |
| Bold | 16.5% | 1.9% | 8.0% | 90.1% |

62% of the mornings had a pattern of some kind. The three columns on the right are for every morning. With a pattern they hardly change, by four points at most, and no kind ends above its start more often with one than without. So a pattern says what a plan is about and where its prices are; it does not make the plan better.

The sample week is kinder than a real one. Three of four of its stock-days end above the day before, so only 1 of the 70 plans in its match gets out, and the two teams make 726 and 590 points. Bombs go off about as often in both. See "What real weeks are like" and "How often a bomb goes off" below.

## The 2:00 PM check (`plan.js`)

| Rule | |
|---|---|
| On the first and the last trading day of the week, the team talks about one plan: the stock furthest along that is still running. | |
| A standing order comes first, if the player has set one. Without one: both agents agree, and they do it. They split, and the player breaks the tie, with 15 minutes to answer. Nobody answers: the agent the player named for that decides. | |
| The choice is to keep the plan or to bank now, at the first price after the answer. | |
| A plan that reached its bank price in the half hour before, and is still there, can also be raised to the next bomb. If there is none left, it runs to the close. Banking it never pays less than the price it had already reached. | **choice** |
| The raised price belongs to the kind of plan it was raised from. Another kind goes by its own price, and back on the first one the raised price is back. | **choice** |
| Standing orders, set ahead: "Ask me", "Keep the plan" or "Bank early". Bank early only ever banks a gain: if the price is at or below where the stock started, the plan goes on. | **choice** on the last part |
| When an agent has nothing to say, because its call failed, nothing changes. | **choice** |
| On a day that closes at 1:00 PM, the check is at 11:00 AM: two hours before the close, as always. | **choice** |

## The lineup (`lineup.js`)

| Rule | |
|---|---|
| Two Stars, two Cores, three Supports. It can change until the opening bell at 9:30 AM ET. | |
| Each morning the team sets it: Shadow names one Star, the coach names the other, and the coach orders the rest. The player can move anyone, for that day. | |
| A Star must be a stock the team has studied. If a team has studied fewer than two of its seven, another stock may stand in, and the player may change which one. As soon as a second stock is studied, it takes the stand-in's place. | **choice** on all but the first part |
| Standing order for the day after a hard fall (a close one normal day or more down): move it to Support, or leave it. | |
| If the player had already set the lineup of the day after the fall, the order still holds: every stock that fell goes to its end and the others move up, in the player's own order. The same when the order is only given on the morning after; taken back before the bell, it gives the player's lineup back. A fallen stock stays a Star only when nobody else was studied. | **choice** |

## Signing a free agent (`lineup.js`)

| Rule | |
|---|---|
| One a week, first come first served, at any hour. | |
| The new stock plays from the next opening bell and brings its plan along. The stock it replaces plays until then. | |
| In a lineup the player set, the new stock takes the place of the one that left, but a Star's place only if it has been studied: else the first studied stock below the Stars moves up, and the new one takes its place. | **choice** |
| After the last bell of the week there is nothing left to sign for. | **choice** |

## The group and the cup (`cup.js`)

| Rule | |
|---|---|
| A group lasts three weeks and everybody meets everybody once. The top two go to the cup. | |
| The table: wins, then all points, then the best single week, then who joined first. A tied match is half a win for both. | **choice** |
| A match that is still being played already counts its points in the table. Nobody has won it until the week is over. | **choice** |
| Four groups send eight teams. Each group winner starts against a runner-up from another group, and two teams of one group can only meet again in the last week: in the final, or in the match for third place. One week a round. | |
| A tied cup match goes to the higher seed. Group winners are seeds 1 to 4, runners-up 5 to 8, each by record. | **choice** |
| The two losing semifinalists play for third place in the week of the final, so every cup week is a draft of four as well. | **choice** |

## A real week against the computer (`solo/`, `real/`)

Everything above holds in it. This is what it adds.

### Which weeks, and where their prices come from (`real/weeks.js`, `real/prices.js`)

| Rule | |
|---|---|
| A week can be played from the morning after its last day on, and until its first day is 20 days ago: the game asks for no older prices within a day. Usually those are two weeks. | |
| It has four or five days, all of them full ones. A week with a day that closes early is left out. | **choice** |
| The player's own browser asks the route the app's charts ask, `/api/stocks/historical`, and only once a real week is picked: first the days of all 40 stocks, SPY and nine sector funds, then their bars of five minutes, which the game puts together into half hours. That is 100 requests, and 300 units of the feed when the route has none of the answers at hand: one for a stock's days, five for its bars. There are never more while the page is open, whichever weeks are played. | |
| One request after the other, 2.6 seconds apart, so never more than 24 in a minute. The route takes 30 a minute from one address, so six are left for the player's own charts. After an answer that came from the cache in front of the route the next one goes out half a second later. | |
| On a phone or a tablet nothing is asked for while the game is not on the screen, because the phone would cut it off. It goes on where it was once the player is back. So that it does not go dark by itself, its screen stays on until all the prices are in. On a computer it goes on behind another tab. | **choice** |
| The first refusal, failure or missing answer ends it for good, and so does an answer with days where bars were asked for, which is what the route sends when the feed has none. The sample week is back, with what the player had picked for the team, and the line on top says at which stock it stopped. | |
| The prices stay in the memory of the page and are gone with it. They are not saved, written down or sent on. | |
| The draft opens once every stock's days are there, after about two minutes. The first bell can ring once the bars are there, about two minutes after that. What the player brings can be changed the whole time. | |

### What is worked out from them (`real/market.js`, `real/reading.js`)

| Rule | |
|---|---|
| A normal day is the app's own number for it (`api/volatility/thresholds.js`), from the days before the week. It stays the same all week. | |
| What a chart looks like, counted in normal days: **just broke out** if it closed over an old high in the last three days and is still there; **climbing** if it is over its 20-day average, that one is over the 50-day one, and it rose 1.5 normal days in four weeks; **falling** if it is under its 20-day average, that one is under the 50-day one, and it fell one normal day or more in four weeks, or three or more while the averages still point up; **turning** if it is up from a real dip, or back over its average after a fall; else **sideways**. | **choice** |
| A day starts at its opening price, and a plan hears that one first. A plan that is past one of its prices there ends at the opening price. Nobody can change it before that: a word said right after the bell counts from the end of the first half hour. | |
| A half hour is made of those of its six bars that are there. One without any stands still. A day with fewer than ten of its thirteen half hours has no price at all, so the stock makes 0 points. | **choice** |
| After a split all prices are counted in the new shares. A dividend is not added back, as in the app: the price falls by it. | |
| A safe plan looks at SPY and its fund at the end of each half hour, and leaves at the next price. | |

### The clock (`solo/game.js`)

| Rule | |
|---|---|
| The week is played day by day at the screen's own speed, a half hour in 0.6 seconds. It stops at 2:00 PM on the first and the last day when the two agents split, on every evening, and on Wednesday morning for the free agents. A day that runs can be paused at any moment, and what the player says meanwhile counts from that moment. | **choice** |
| Every real week stands on its own. It is the group's first one, so nobody has played yet, and the table does not go on into another week. | **choice** |

### The three teams of the computer (`real/people.js`, `solo/facts.js`)

| Rule | |
|---|---|
| Steady Hands, the player's opponent, has the Capital Preserver. Dip Society has the Contrarian and Late Tape the Diversifier. Each has a standard push and the two habits its coach starts with. | **choice** |
| In every round of the draft such a team takes the stock its own coach wants most of those that are left. | **choice** |
| Every morning its coach puts the seven in order: how much it likes a stock, and what the stock did over the last two days. | **choice** |
| Its coach writes every plan from the chart's patterns, the same way the player's coach does. It pushes a step harder on a day that begins 80 points or more behind in its match, and a step less when it is as far ahead. | **choice** |
| At 2:00 PM its coach decides alone. It signs no free agent. | **choice** |
| They know what the player's own team knows, the days that have closed, and never a day that is still to come. | |

### What real weeks are like

Played with this code: 192 weeks of 2013 to 2018 with each of the six coaches, 1,152 in all, on real daily prices. Thirteen of the forty stocks are not in those prices, so another one stands in for each, and every stock's moves are scaled to the normal day it has in the sample. SPY and each sector's fund are the average of their stocks. The half hours are drawn between each day's real prices, because no older ones are free to use. The player takes the first stock on the board each time and sides with one of the two agents by chance.

| | |
|---|---|
| That player wins | 48 to 55% of the weeks, with every coach |
| Points of a team in a week | 132 on average, half of them between -15 and 279; as many as in the sample week (590 or more) in 4 of 100 |
| One day's gap between the two teams | usually up to 130 points, to either side |
| On Monday evening the player is far behind, or far ahead | 17% and 15% of the weeks |
| Of a week's 35 plans | 2 to 3 bank their points, 6 to 9 get out, 20 to 26 run to the close |
| Bombs of a team in a week | 4 to 5 BaggerBombs (3 and 5 in the sample week), one Double Bagger, a TenBagger in one week of five; a Bust in two weeks of three |
| The chance to win on the screen | comes true: with two days left, where it said 25%, 22% were won; 42 and 39; 57 and 62; 75 and 77; 92 and 93 |

## What backing gets (`week.js`)

If backing joins the game, it reads one thing: each team's points for the week, whether the week is final, and who has the most (two teams can share it). It never reads a stock.

## Still open

- **How often a bomb goes off.** On real days a stock goes up one normal day on 13% of them, one and a half on 4% and two on 1.5% (590,356 days of the same stocks). In the sample week it is 13.5, 2 and 0.5% of its 200. One number decides that: how a normal day is measured. A normal day a fifth smaller would bring about 22, 8.5 and 3.4% (an estimate). To be settled once real weeks have been played.
- **Overnight news and the lineup.** A player awake at 9:25 AM can move a stock that jumped overnight into a Star's place. Both sides can, and an absent player's agents set theirs at 8:00 AM. Watch it in testing; the fix would be to count the night in the role the stock had the day before.
- **The agents' opinions** come in from outside. How Shadow and the coach rank stocks, which plan they would change for the score, or how they vote at 2:00 PM is not in the rules. Against the computer a few lines of arithmetic stand in for them (`solo/opinions.js`, `solo/scouting.js`), in a real week too: its prices are real, and how good a business is or what Shadow has studied is still a sample. There the two offer to play one of the team's own stocks bolder when it is far behind, or safer when it is far ahead, and only where its chart has a pattern for that. Nine of the 24 habits change no points there: what each habit does to an agent is to be written with the live agents.
- **The rivals' plans in the sample week** are all Balanced, as in the mockup. In a real week each rival's own coach writes them.
- **Whether real prices may be shown to invited players** is a question of the price feed's licence. Until it is answered the real weeks stay behind `?flagship=1`.
- **Not here either:** which stocks are in play in a live week, when its draft opens, and where any of it is stored.
