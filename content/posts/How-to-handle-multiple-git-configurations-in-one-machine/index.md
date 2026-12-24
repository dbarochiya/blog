---
title: "How to handle multiple git configurations in one machine"
subtitle : "You might get hard time managing many cats but when it comes to git profiles there is something we can do"
cover : "./cover.jpg"
date: "2021-01-03T19:29:31.900Z"
tags: [Tech]
published: true
---

![Multiple Git profiles illustration](./cover.jpg)

Let's get straight to the solution — the answer lies in the `.gitconfig` file, which is the starting point Git uses to identify what configuration needs to be loaded. The idea is to segregate repos on your machine into separate directories per profile and then define a `.gitconfig` file for each profile.

---

## Step 1 → create separate directories for repos

This is where you start — organize the projects you are working on into separate folders by the profiles you want to work with. For example, let's say there are two Git profiles you use (this covers most of us):

- `WORK` → for work related projects
- `PERSONAL` → for open source and side projects

## Step 2 → create global git configuration

Create the global `.gitconfig` file in your home directory if it doesn't already exist and add each profile directory as an entry like the example below. It is intuitive what it does — if the directory path of a repo matches one of the paths in `includeIf`, Git loads that profile-specific configuration file; otherwise it uses the default configuration.

File → $HOME/.gitconfig

```ini
[includeIf "gitdir:~/personal/"]
  path = ~/.gitconfig-personal
[includeIf "gitdir:~/work/"]
  path = ~/.gitconfig-work
```

## Step 3 → create individual git configurations for profiles

We referenced `.gitconfig-personal` and `.gitconfig-work` in the global config above, so now let's create them. These individual files can contain all profile-specific customization, from user name and email to commit hooks.

File → $HOME/.gitconfig-work

```ini
[user]
 name = work_user
 email = work@email
```

File → $HOME/.gitconfig-personal

```ini
[user]
 name = personal_user
 email = personal@email
```

---

## Let's verify

Just like that we are set !!  Now you will be having three git files in your home directory.

![asset-1.png](./asset-1.png)

Now we will create and initiate a new git repo in the work and personal directories and check the configurations. 

```bash
$ cd ~/work
$ mkdir work-test-repo
$ cd work-test-repo
$ git init
  Initialized empty Git repository in /Users/dbarochiya/work/work-test-repo/.git/
$ git config -l
  credential.helper=osxkeychain
  includeif.gitdir:~/personal/.path=~/.gitconfig-personal
  includeif.gitdir:~/work/.path=~/.gitconfig-work
  user.name=work_user
  user.email=work@email
  core.repositoryformatversion=0
  core.filemode=true
  core.bare=false
  core.logallrefupdates=true
  core.ignorecase=true
  core.precomposeunicode=true
```


```bash
$ cd ~/personal
$ mkdir personal-test-repo
$ git init
  Initialized empty Git repository in /Users/dbarochiya/personal/.git/
$ git config -l
  credential.helper=osxkeychain
  includeif.gitdir:~/personal/.path=~/.gitconfig-personal
  user.name=personal_user
  user.email=personal@email.com
  includeif.gitdir:~/work/.path=~/.gitconfig-work
  core.repositoryformatversion=0
  core.filemode=true
  core.bare=false
  core.logallrefupdates=true
  core.ignorecase=true
  core.precomposeunicode=true
```

Voila - see the different email and user name is changed in both case. Depending on the path of the git repo it is able to use the custom `gitconfig` files.