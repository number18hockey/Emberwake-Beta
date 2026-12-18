# Playing together

## Put away in the Hearth, for now

**PLAY TOGETHER** is not on the Hearth's title or in its menu at present. Two browsers were set to share one town, and the town did not hold together between them: the visitor was given the town's books but not the host's warden, the visitor's day stood still while the host's ran on, the two saw different numbers of soldiers, and what the visitor did was written over. Until a shared town holds, it is put away rather than offered half working. Nothing of it was taken out.

To try it all the same, put `?together=1` on the end of the game's address (or open it with `window.EW_TOGETHER = true`): **JOIN A FRIEND** and **HOST A WORLD** come back, and what follows is how they work.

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
