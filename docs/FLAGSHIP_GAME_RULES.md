# The flagship game: the rules

Version 4, January 1, 2027. The rules of the mockup Flash approved on December 31, 2026 ("I want to build this"), and since January 1 the plans rest on chart patterns, as Flash asked after playing: bold on riskier patterns, safe with an eye on the sector and SPY, and a reason for each price. The tests play the sample week. It ended where the mockup did, 709 to 612, until the plans had patterns; now it ends 726 to 590.

A rule changes here, in the code and in a test, all in one commit. Rows marked **choice** were not visible in the mockup or not asked for. They were decided while writing the code and are Flash's to change.

## Where it is

| | |
|---|---|
| The rules on this page | `src/flagship/`, one file for each part below |
| The six coaches and their habits | `src/flagship/coaches.js` |
| The sample week: its stocks, prices and opinions, all made up | `src/flagship/sample/` |
| The screens | `src/components/Flagship/` |
| The one way in | `src/screens/LeagueScreen.jsx` |

To see it, open League with `?flagship=1` at the end of the web address. `&at=draft`, `&at=monday`, `&at=check` or `&at=wednesday` after it opens the week at that moment. It says on every page that it is a sample, it saves nothing and it calls nobody. It opens only while the app shows League at all (`LEAGUE_HIDE_ENABLED` in `src/config/featureFlags.js` is off).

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

A real week is also much quieter than the sample week, which was made up to show every kind of ending. See "How often a bomb goes off" below.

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

## What backing gets (`week.js`)

If backing joins the game, it reads one thing: each team's points for the week, whether the week is final, and who has the most (two teams can share it). It never reads a stock.

## Still open

- **How often a bomb goes off.** On real days a stock goes up one normal day on 13% of them, one and a half on 4% and two on 1.5% (590,356 days of the same stocks). One number decides that: how a normal day is measured. To be settled on a real past week.
- **Overnight news and the lineup.** A player awake at 9:25 AM can move a stock that jumped overnight into a Star's place. Both sides can, and an absent player's agents set theirs at 8:00 AM. Watch it in testing; the fix would be to count the night in the role the stock had the day before.
- **The agents' opinions** come in from outside. How Shadow and the coach rank stocks, which plan they would change for the score, or how they vote at 2:00 PM is not in the rules. The sample week has made-up ones (`sample/opinions.js`, `sample/scouting.js`). There the two offer to play one of the team's own stocks bolder when it is far behind, or safer when it is far ahead, and only where its chart has a pattern for that. Nine of the 24 habits change no points there: what each habit does to an agent is to be written with the live agents.
- **The rivals' plans.** In the sample week all of them play Balanced. Against the computer each rival's own coach has to write them.
- **Not here either:** which stocks are in play, how a normal day is measured (the app's 14 day measure is the plan, fixed for the week), when the draft opens, and where any of it is stored.
