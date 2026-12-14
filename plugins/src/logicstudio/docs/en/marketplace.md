# Marketplace and modules

Blocks and components come from **Logic Studio modules**. The engine ([Logic Studio Engine](logicstudio-engine)) installs them by itself, from the **Marketplace**, a window of the IDE: no AppStore and no restart of lilOS are needed. The module **Base blocks** ([core](core)) is always there: the engine carries it.

Since Logic Studio IDE 2.0.0 and engine 2.0.0. Before, blocks came from kernel modules (`logicstudio-core`, `logicstudio-ui`…) installed from the AppStore: those already installed keep working until an administrator replaces them (see **After the update**, below).

## Opening the Marketplace

- In the Ribbon, **File → Marketplace** (in the **Logic Studio IDE** panel, next to **Settings**).
- At the end of the blocks or components palette, **+ More modules**.
- In **Logic Studio settings → Modules**, the **Marketplace** button.

There is one Marketplace per IDE window, and it closes with it. Every time it opens it reads the sources again.

## What it looks like

At the top:

- **Search modules**: by name, description and prefix of the types (type `sig` to find Signals).
- **Category**: Base, Math, Signals, UI components, Charts, Data, Network, lilOS, Hardware, Other.
- **Show**: **All the modules**, **Installed**, **With updates**.
- **Check again**: reads the sources at once.
- **Update all**: updates every module that has a newer version.
- **Sources** (administrators only): see **Sources**, below.

Below, a card for each module: icon, name, latest version, description, how many blocks and components it has, who publishes it, which source it comes from and, if it has any, what it may do (for example «It may: network, files»). The tags say whether it is installed **for you** or **for everybody**, and which version.

## Installing

- **Install for me**: every user can. The module is yours only: other users do not see it.
- **Install for everybody**: administrators only. The module is there for every user of this lilOS.
- **Ask for everybody**: users who are not administrators send a notification to the administrators, who install it for everybody from their Marketplace.

Before installing, a box shows what comes with the module: its **dependencies** (other modules it needs, each with its reason) and what the module **may do**. **Install** confirms, **Cancel** leaves everything as it is. The module can be used at once: the palette updates by itself.

If a module does not start, the engine removes it and leaves everything as before; the card shows the error. If an update does not start, the version before comes back.

## Updating

The IDE looks for new versions **at every start** and **every time you open the Marketplace**. Each new version is told once, as a notification. Updates never happen by themselves: **Update** on a module's card, or **Update all**. An administrator also updates the modules installed for everybody.

Tests and programs opened by the IDE use the new version from their next start. An **active program** goes on with the version it started with: in the IDE's Home, **Restart now** ("Starts it again with the modules as they are now") restarts it at once.

## Removing

**Remove** takes away a module installed for you. **Remove for everybody** (administrators only) takes it away from everybody; **Base blocks** cannot be removed. The blocks of a removed module stay in the schemas, dashed, and the programs that use them do not start until you install it again.

## Missing modules

When you open a project (or an app made with **Create app…**) that uses blocks or components no module of yours has, **Modules missing for this project** opens: the list of the Marketplace's modules that have them, with **Install for me** and, for administrators, **Install for everybody**. **Cancel** opens the project anyway: the missing blocks are dashed. If no source has those blocks, the box lists the missing types.

## Sources

A source is a git repository with a folder of modules and its `catalog.json`. GexyLab's source (lilOS's official repository, folder `logicstudio-modules`) is there by default: it can be turned off and removed like the others.

Only administrators manage the sources (**Sources** in the Marketplace): **Add the source** (name, `https://…` address of the repository, folder of the modules), **Turn off** / **Turn on**, **Remove**. Users install only from sources that are on. The engine downloads with git of the computer where lilOS runs, from the newest version of the source with a `vX.Y.Z` tag.

## The Control Panel

Administrators find **Control Panel → Logic Studio** (in the group of the apps): the engine's limits and quotas, running programs, hardware, and the **Modules** section with the modules installed for everybody and for each user and the settings of each module. **Credits** lists the external libraries of the modules.

## After the update

The old kernel modules (`logicstudio-db`, `logicstudio-charts`…) stay and work as before. An administrator replaces them from **Control Panel → Logic Studio → Modules → Old packages to replace**: **Replace** installs for everybody the Logic Studio module that replaces it, with the same settings; then **Remove the old package** removes the kernel module (lilOS removes it at its next restart).

## See also

- [Test and active programs](ide/run)
- [Making an app](ide/create-app)
- [Logic Studio Engine](logicstudio-engine)
