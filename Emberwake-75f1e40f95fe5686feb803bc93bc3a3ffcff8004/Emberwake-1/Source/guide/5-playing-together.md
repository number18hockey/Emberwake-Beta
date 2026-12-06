# Playing together

## Open the Hearth

The game starts on its regular account screen. Sign in or create a local profile, then choose **ENTER THE HEARTH** to play the top-down game. Your Hearth can be played offline and is saved in this browser.

## Host a shared world

Choose **HOST A WORLD** on the title screen and sign in to your online account. Open **PRIVATE WORLD** to load your saved town. In the Hearth, press **P** to start a shared session and show its invitation code. Keep the game open while friends are visiting.

The host panel lists visitors and lets you assign or change their role, or revoke access:

- **Spectator** can wander as a ghost but cannot act.
- **Adventure** can fight animals and gather resources, but cannot change the town.
- **Partner** has all permissions.

## Join a world

Choose **JOIN A WORLD**, sign in to your online account, and enter the host's code. You wait in the host's visitor list until they assign you a role. Once approved, you enter their top-down Hearth with the permissions they chose.

## Online service requirement

Online accounts and shared worlds need the Emberwake social API. A static GitHub Pages site does not provide that API by itself, so account registration and cross-device joining will not work there until the service is deployed and configured. For local testing, start `social_server.py` as described in the source README. For internet use, host the game and service behind HTTPS on the same origin with persistent database storage.
