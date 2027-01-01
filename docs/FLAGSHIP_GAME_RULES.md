# The flagship game: the rules

Version 3, January 1, 2027. These are the rules of the mockup Flash approved on December 31, 2026 ("I want to build this"). The tests play the mockup's sample week and end where the mockup ends, 709 to 612.

A rule changes here, in the code and in a test, all in one commit. Rows marked **choice** were not visible in the mockup. They were decided while writing the code and are Flash's to change.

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

Every stock plays by a plan. It lasts one day and gets new prices every morning.

| | Banks its points at | Gets out at |
|---|---|---|
| Safe | 1 normal day up (BaggerBomb) | half a normal day down |
| Balanced | 1.5 up (Double Bagger) | 0.9 down, just before a Bust |
| Bold | 2 up (TenBagger) | 1.4 down, just before a Crash |

| Rule | |
|---|---|
| A plan ends at its bank price, at its get-out price, at the 2:00 PM check, or at the close. Once it has ended, the rest of the day counts for nothing. | |
| The coach's push sets where a plan starts on the dial: Measured is Safe, Standard is Balanced, Aggressive is Bold. | |
| The player can change a plan at any moment, but not the one the two agents are arguing about at 2:00 PM. It counts from then on, on the next days too. If the price is already past the new price, the plan ends right away at the current one. A change after the plan has ended is about the next day. | |
| Prices are whole cents, and the price on the screen is the price that decides: a stock whose price reads the same as its plan's price has reached it. | **choice** |
| A stock that opens past one of its plan's prices ends at the opening price. | **choice** |
| When one price bar touched both prices, the plan got out. A bar does not say which came first, so the careful reading wins. In the same way, a bar that touched a bust and the bank price had the bust first. | **choice** |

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

- **Overnight news and the lineup.** A player awake at 9:25 AM can move a stock that jumped overnight into a Star's place. Both sides can, and an absent player's agents set theirs at 8:00 AM. Watch it in testing; the fix would be to count the night in the role the stock had the day before.
- **The agents' opinions** come in from outside. How Shadow and the coach rank stocks, lean on the dial or vote at 2:00 PM is not in the rules. The sample week has made-up ones (`sample/opinions.js`), and there nine of the 24 habits change no points: what each habit does to an agent is to be written with the live agents.
- **Not here either:** which stocks are in play, how a normal day is measured (the app's 14 day measure is the plan, fixed for the week), when the draft opens, and where any of it is stored.
