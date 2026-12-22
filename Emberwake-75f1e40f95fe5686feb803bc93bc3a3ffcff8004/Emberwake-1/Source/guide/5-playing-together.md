# Playing together

## Two wardens, one town

A friend can join your town and play it with you. Each of you has a warden of your own, and the town is one town: one store, one fire, one day, the same people and the same foes. Up to three friends can join.

**How to begin.** One of you chooses **HOST A WORLD** on the title. Their town opens with a six-letter game code. The other chooses **JOIN A FRIEND** and types the code. (See *When you host*, below, for what the code's panel says.) Put `?together=0` on the end of the game's address to take both buttons off the title.

![A friend in the town: their plate under the map with GIVE and CALL, and the card that hands over what you carry](pictures/hearth_together.jpg)

**What is shared.**

- **The store.** What either of you banks is the town's, and either of you can spend it. A building is paid for once, whoever lays it out.
- **The town.** Buildings, the fire, the gates, the people and the soldiers are the same in both games. A building one of you lays out goes up in both, and your hands at it count as a warden's wherever the other is.
- **The day.** It is the same hour of the same day for both of you.
- **Foes.** A raider, a wolf or a captain in one game is in the other, with the same life. A blow from either of you takes life from it for both.
- **The country.** Wood, stone and what else you take from the land is gone from it for both of you. So is a camp's loot, once one of you has taken it. A waystone or a brazier either of you lights is lit in both games, a stronghold either of you frees is free in both, and a wound in the dark that either of you wakes goes on for as long as one of you stands in it.
- **What the town has learned.** A blueprint or a tome either of you uses teaches the town. Arms and tools ordered at the forge are ordered once, whoever orders them.
- **Raids.** The warning at the top of the screen (who, how many, by which road, how long), the fight, and the card that tells of it afterwards stand in both games.

**What is your own.** Your pack, your weapon and armour, your salves and fire pots, your life, and where you stand. A friend arrives with an empty pack and two salves. What they carry is kept in their own browser for that town, so they come back with what they left with.

**The friend's plate.** Under the corner map there is a plate for each friend: their name, their life, and where they are (*beside you*, *near, west*, *far north-east*). When they are off the screen an arrow at its edge points to them.

- **GIVE** (or **N**) opens a card with everything you carry: each material, your salves and your fire pots. Press **1**, **5** or **ALL** beside one to hand that many over. It lands in their pack wherever they are, both games say who handed what, and whatever does not fit in their pack comes back to you.
- **CALL** (or **Y**) sounds a horn and puts a gold mark on the ground where you stand, with your name, in your friend's game.
- **Enter** lets you type something to say. It is shown in the news of both games.

**When one of you falls.** A warden who goes down with a friend on their feet nearby lies for about fifteen seconds, not two and a half. The friend is told where they lie. Standing by them and holding **E** for two and a half seconds raises them where they fell, with two fifths of their life and everything they carried. If nobody comes in time they wake as they would alone.

**How the game changes while a friend is there.**

- Neither the menu, the map nor the command view stops or slows the day.
- Nobody can rest until dawn.
- A raid is half as large again for each friend in the town.

**What stays the host's.** The squads and their orders, the council and what it learns, the war table, and the choices a visitor or an event asks for. A friend who tries one of these is told it is the host's to decide. The town is saved only in the host's browser, and it closes to friends when the host leaves.

**Roles.** A friend joins a town as a **partner**, who can do all of the above. In **PLAY TOGETHER** (in the menu) the host can make a friend a **visitor**, who fights, gathers and banks but cannot build, or a **spectator**, who only watches. **NEW JOIN DEFAULT** there sets what the next friend to join will be.

**What keeps to the host.** Bands out at night, and what happens by the wayside, come only to where the host walks. A friend alone on a far road has a quieter time of it.

## Open the Hearth

The game opens on its title: **CONTINUE** goes back to your town, and **NEW TOWN** forges a new one (see *The Hearth: How it is played*). Your Hearth can be played offline and is saved in this browser.

## When you host

**HOST A WORLD** on the title opens your town (or a new one, if there is none) and its **PLAY TOGETHER** panel, which shows the town's game code. One line under the code says how it is going: **Getting ready...** while the game looks for a message board to pass the code on, and **Ready. Up to 3 friends can join with this code.** once one answers. Until a board answers, the code is grey and **COPY** is off: a code no board carries can bring nobody.

Some networks (a school's, a workplace's, some home routers) let no message board through. If none has answered after about ten seconds, the line says **Can't reach any message board from this network: co-op won't work here.**, with **TRY AGAIN** at its end. The game then stops dialing: it tries again only when **TRY AGAIN** is pressed, or once every five minutes. Close the panel while no board answers and nobody is with you, and hosting stops.

Once a board has answered, the town stays open to friends after the panel closes. **OPEN TO FRIENDS:** and the code stand under the map by the clock while it is (green while a board answers, grey while none does), and a click on it opens the panel again. While nobody has joined, **STOP HOSTING** at the end of the line closes the town to friends: the code stops working until **PLAY TOGETHER** is opened again. Quitting to the title closes it too.

![PLAY TOGETHER on a network that lets no message board through: one line, and TRY AGAIN](pictures/hearth_together_cant.jpg)

## Host a shared world

Choose **HOST A WORLD** on the title screen. No online username or password is needed; the game creates a guest profile for this browser. Open **PRIVATE WORLD** to load your saved town. In the Hearth, press **P** to start a shared session and show its invitation code. Keep the game open while friends are visiting.

The host panel lists visitors and lets you assign or change their role, or revoke access:

- **Spectator** can wander as a ghost but cannot act.
- **Adventure** can fight animals and gather resources, but cannot change the town.
- **Partner** has all permissions.

## Join a world

Choose **JOIN A WORLD** and enter the host's code directly; the game creates a guest profile for this browser without showing a login page. You wait in the host's visitor list until they assign you a role. Once approved, you enter their top-down Hearth with the permissions they chose.

Guest profiles and their private towns are tied to the browser that created them. Clearing that browser's site data removes the saved guest access.

## Online service requirement

Online accounts and shared worlds need the Emberwake social API. A static GitHub Pages site does not provide that API by itself, so account registration and cross-device joining will not work there until the service is deployed and configured. For local testing, start `social_server.py` as described in the source README. For internet use, host the game and service behind HTTPS on the same origin with persistent database storage.
