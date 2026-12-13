# Campus Lost & Found

A small website for your college. A student posts a lost or found item.
Another student sees the post and starts a private chat. Only students with a
`@anurag.edu.in` email can join.

You can run it on your own computer. You can also publish it on the internet.

---

## Part 1: Start the app on your computer

### Step 1: Install Node.js

The app needs a program called Node.js to run.

1. Go to <https://nodejs.org>.
2. Download the version marked **LTS** (it is 22.5 or newer).
3. Install it. Click Next until it finishes.

To check, open a terminal and type:

```
node -v
```

You should see a number like `v22.5` or higher.

### Step 2: Open a terminal in the project folder

A **terminal** is a black window where you type commands.

- On Windows: open the project folder, right-click, and choose
  "Open in Terminal".
- On Mac: open Terminal, then type `cd ` and drag the project folder into the
  window. Press Enter.

### Step 3: Install the parts the app needs

Type this once. It downloads the parts. It can take a minute or two.

```
npm install
```

### Step 4: Check the settings file

The file `.env.local` holds your private settings. It is not in git, so nobody
else can see it.

Open `.env.local` and check that these five lines are there:

```
COLLEGE_NAME=Anurag University
COLLEGE_DOMAIN=anurag.edu.in
ADMIN_EMAIL=admin@anurag.edu.in
ADMIN_PASSWORD=your own password
SESSION_SECRET=a long random text
```

Rules:

- `ADMIN_PASSWORD` must not be `admin1234`. The app will not start with it.
- `SESSION_SECRET` must be 32 characters or longer. Make it random. Do not
  share it. If you change it, every user must log in again.

If the file is missing, make it with the five lines above.

### Step 5: Start the app

```
npm run dev
```

Wait for the words **Ready**. Then open <http://localhost:3000> in your
browser.

To stop the app, press `Ctrl` and `C` together in the terminal.

**If port 3000 is busy:** the app will say `Port 3000 is in use ... using port
3001 instead`. It then gives a different address, like
`http://localhost:3001`. Open that address.

**Tip:** `npm run dev` is for testing. To run the normal version:

```
npm run build
npm start
```

### Where your data is stored on your computer

- Posts and users: the file `data/app.db`.
- Photos: the folder `public/uploads`.

On the published site, the data goes to Cloudflare instead. You do not need
to do anything for that.

---

## Part 2: Log in as admin

1. Open <http://localhost:3000/login>.
2. Email: `admin@anurag.edu.in`.
3. Password: the value on the `ADMIN_PASSWORD=` line in `.env.local`.

After you log in, you see an **Admin** link in the top bar. It shows all posts,
all users, and any reports. You can hide or delete a post there.

The admin account is made automatically the first time the app starts.

---

## Part 3: Publish it on the internet

The site is a Freebuff Site. It runs on Cloudflare. It needs five settings
before it can start.

A **setting** is a name and a value you save on the site's settings page. The
app reads them when it starts. Another name for setting is "environment
variable".

### Step 1: Open the site settings

1. Open your site in Freebuff.
2. Open **Settings**.
3. Find the page called **Environment variables**, **Variables**, or
   **Secrets**.

### Step 2: Add the five settings

Add each row below. Copy the names exactly.

| Name | Value |
|---|---|
| `COLLEGE_NAME` | `Anurag University` |
| `COLLEGE_DOMAIN` | `anurag.edu.in` |
| `ADMIN_EMAIL` | `admin@anurag.edu.in` |
| `ADMIN_PASSWORD` | The same password you use on your computer |
| `SESSION_SECRET` | The same secret you use on your computer |

To get the last two values, open `.env.local` and copy the text after the `=`
sign.

### Step 3: Publish

1. Press the **Publish** button for the site.
2. Wait for it to finish. This can take a few minutes.

### Step 4: Check the live site

1. Open the site address in your browser.
2. Log in with the admin email and password.
3. Post one test item and add a photo.
4. Delete the test post.

If the site shows an error that starts with **Refusing to start**, one of the
five settings is missing or wrong. The message says which one.

### Important

- Keep `SESSION_SECRET` private. Do not put it in a chat or in a file in git.
- If you change `SESSION_SECRET` later, all users must log in again.
- The first publish makes the admin account. Use the same `ADMIN_PASSWORD`
  after that, or you cannot log in.
- The live site starts with empty data. Posts and users on your computer do
  not move to the site. Students must sign up again on the live site.

---

## If something goes wrong

| Message | What to do |
|---|---|
| `Refusing to start: set ADMIN_PASSWORD` | Add `ADMIN_PASSWORD` to `.env.local` with your own password. |
| `Refusing to start: set SESSION_SECRET` | Add a random text of 32 or more characters. |
| `Only emails that end with @anurag.edu.in` | Log in with a college email, not a Gmail address. |
| The page says "This site can't be reached" | The app is not running. Type `npm run dev` again. |
| `Port 3000 is in use ... using port 3001` | Your app is open on a different address. Open the address it prints. |
| `EADDRINUSE` (from `npm start`) | Another copy already uses port 3000. Close the other terminal, then run `npm start` again. |
