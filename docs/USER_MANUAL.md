# CommonWire User Manual

CommonWire is a free, open-source platform for city communications teams. It gives each city a public newsroom, an emergency alert banner, a subscription center, a public-records archive, and a staff console for planning and publishing communications.

This manual is for city staff and administrators. Residents never need an account.

---

## 1. Getting started

### 1.1 Register your city
1. Go to **Register a city** on the CommonWire home page.
2. Sign in or create a staff account (Microsoft or email and password).
3. Fill in your city's official name, a short name, and the **web address** you want (for example `springfield` gives you `commonwire.civicplexus.org/springfield`). The web address can't be changed later.
4. Pick your brand colors, contact details, time zone, departments and neighborhood zones.
5. Select **Create my city**. You become the city's first **Publisher** and land in your staff console.

New cities start with three pre-approved crisis holding statements (boil water, severe weather, road closure). Everything else starts empty.

### 1.2 Sign in
Open `/<your-city>/admin`, or use **Staff sign-in** in the footer of your newsroom. Use **Continue with Microsoft** if your city runs Microsoft 365, or sign in with email and password.

### 1.3 Roles
| Role | Can do |
| --- | --- |
| **Department Drafter** | Write and edit drafts, build marketing plans, log media inquiries, upload brand assets, submit posts for review. |
| **PIO Reviewer** | Everything a Drafter can, plus approve posts or send them back. |
| **Publisher** | Everything above, plus publish, use emergency fast-track, manage alerts, staff, city profile and delivery accounts. |

A person can be on staff for more than one city, with a different role in each.

### 1.4 Add your team
1. Ask each person to create a staff account first (they'll see "No staff role yet" — that's expected).
2. Go to **Settings → Staff**, enter their email, pick a role, select **Add**.
3. To change or remove someone, use the role menu next to their name.

---

## 2. Connect email and text messaging

CommonWire sends through your city's own accounts, so you control cost, sender identity and records.

Go to **Settings → Email & text delivery**.

### 2.1 Email — SendGrid
1. In SendGrid, verify your sending domain or a single sender (for example `alerts@yourcity.gov`).
2. Create an API key under **Settings → API Keys** with **Mail Send** permission.
3. In CommonWire choose **SendGrid**, paste the key, enter the verified From address, select **Save securely**.

### 2.2 Email — Amazon SES
1. In AWS SES, verify your domain or address and request production access (leave the SES sandbox).
2. Create an IAM user with only the `ses:SendEmail` permission and generate an access key.
3. In CommonWire choose **Amazon SES**, enter the access key ID, secret access key, region (for example `us-east-1`) and the verified From address.

### 2.3 Text messages — Twilio
1. In the Twilio Console, copy your **Account SID** and **Auth token**, and buy or port a phone number.
2. Turn on **SMS Pumping Protection** and restrict **SMS Geo Permissions** to the countries you serve. This prevents fraud that can run up large bills.
3. Register your number for A2P 10DLC (required by U.S. carriers for application-to-person texting).
4. In CommonWire enter the SID, token and the number in `+15551234567` format.

### 2.4 Test and monitor
- After saving, use **Send a test** on each card.
- Keys are encrypted when saved and can never be displayed again. To change them, select **Replace account**.
- **Settings → Delivery log** shows the last 50 messages, their status, and any error returned by the provider.

If no account is connected for a channel, subscribers on that channel are recorded but receive nothing; the delivery log shows them as *skipped*.

---

## 3. Marketing plans

**Staff console → Marketing plans**

1. Select **New plan** and pick a template: *Annual communications plan*, *Crisis communications plan* or *Bond / budget campaign plan*. Templates pre-fill sections you can edit.
2. Fill in: goals and objectives, target audiences, key messages, strategies and tactics, budget, timeline, and content calendar.
3. Each tactic can be **linked to a post** in the Composer, so you can see which tactics have shipped.
4. **Share**: select **Create share link** to get a read-only link for council members and department heads. They don't need an account. Select **Revoke** to turn a link off.
5. **Export**: print to PDF from the plan view, or download the plan as a file.

---

## 4. Composer — create once, publish everywhere

**Staff console → Composer**

### 4.1 Write
The left side is the editor: title, summary, full body, hero image (with **required** alt text), department, audiences, attachments.

### 4.2 Channel previews
The right side shows live previews for every channel:
- **Web & feeds** — the newsroom article and your city's RSS/JSON feeds.
- **Email & text** — select **Auto-fill channels** to generate a 160-character text and an email subject. Choose **neighborhood zones** and **topics** to target subscribers.
- **Social kit** — copy for X, Facebook, Instagram and Nextdoor, plus downloadable preview cards.

### 4.3 Plain-language and accessibility checklist
A checklist runs as you type:
- **Reading grade** — aim for grade 6–8.
- **Image alt text** — required for every image.
- **Links** — broken or unsafe links are flagged.
- **Text length** — texts over 160 characters are flagged.

**Publishing is blocked while any error remains.** Warnings don't block.

### 4.4 Translations
Under **Translations**, add a Spanish (or other configured language) version. A translation must be marked **Reviewed by a person** before it appears publicly. Residents switch languages with the picker in the newsroom header.

### 4.5 Approval workflow
1. Drafter selects **Submit for review**.
2. PIO Reviewer selects **Approve** or **Send back** with a note.
3. Publisher selects **Publish everywhere**.

Every step is saved to the post's **version history** and the **audit log**.

### 4.6 What happens when you publish
- The article appears in the newsroom and feeds.
- Matching active subscribers receive the email or text through your connected accounts. A message confirms how many were sent, failed or skipped.
- The post, email, text and social kit are written to the **public archive** with a tamper-evident fingerprint.
- Editing a published post publishes an update and archives a new version. Subscribers aren't re-notified for edits.

---

## 5. Crisis mode

**Staff console → Crisis & alerts**

- **Alert banner** — create an Info, Advisory or Emergency banner with an expiration time. It shows at the top of every public page until it expires or you end it.
- **Holding statements** — pre-approved templates. Select **Use** to start a post from one, then fill in the bracketed blanks.
- **Emergency fast-track** — a Publisher can publish without PIO review. This is logged prominently in the audit trail.
- **After-action report** — once the incident is over, record timeline, what worked, and what to improve. Reports are kept with the incident.

---

## 6. Media relations

**Staff console → Media relations**

- **Contacts** — reporters and outlets with beat and contact details.
- **Press releases** — mark a post as a press release in the Composer; distribute it to selected contacts.
- **Inquiry tracker** — log each press question, the deadline, who owns it, and its status (open, answered, declined).

## 7. Brand asset library

**Staff console → Brand assets** — logos, photos and templates with usage notes and alt text. Copy links into the Composer.

## 8. Records, retention and audit

**Staff console → Records & audit**

- **Archive integrity** — confirms the fingerprint chain is unbroken. If anyone altered a record, it shows exactly where.
- **Retention** — set retention per record (2, 3, 5, 7, 10 years or permanent). Records past retention are listed for disposition review.
- **Legal hold** — records on hold are never eligible for disposition.
- **Subscribers** — count and opt-in status (contact details stay staff-only).
- **Audit log** — every staff action with who and when.

The public archive (`/<city>/archive`) lets residents and journalists search and export PDF or CSV records, which removes most manual records requests for communications.

## 9. Analytics

**Staff console → Dashboard** shows open and click rates by department, top campaigns, subscriber growth by neighborhood, and an accessibility score based on the checklist. CommonWire uses no third-party trackers.

## 10. City profile

**Settings → City profile** (Publishers): name, seal or logo link, colors, contact details, postal address (required in every email footer), time zone and neighborhood zones. Changes apply to the public site immediately. Choose dark primary colors so white text stays readable.

---

## 11. What residents see

- **Newsroom** (`/<city>`) — filter by department, audience and date.
- **Calendar** — events with one-click calendar download and registration links.
- **Campaign pages** (`/<city>/campaigns/<name>`) — shareable landing pages with surveys.
- **Subscribe** — email or text, by topic and neighborhood, no account. Double opt-in: residents confirm by link before anything is sent. One-click unsubscribe in every message; texts honor STOP.
- **Archive** — searchable public record with PDF/CSV export.

## 12. Compliance notes
- **Accessibility**: designed for WCAG 2.1 AA, the standard in the DOJ ADA Title II web rule (compliance by April 26, 2027 for public entities serving 50,000+, April 26, 2028 for smaller entities and special districts). Automated checks don't replace manual testing with screen readers.
- **Texting (TCPA)**: consent wording and time are recorded for each subscriber; texts include STOP instructions.
- **Email (CAN-SPAM)**: every email includes your postal address and a one-click unsubscribe.
- **Privacy**: subscriber contact details never appear on public pages, feeds or the archive.

## 13. Troubleshooting
| Problem | Fix |
| --- | --- |
| "No staff role yet" | A Publisher must add your email under Settings → Staff. |
| Publish button disabled | Fix the errors in the checklist. |
| Subscribers not receiving messages | Check Settings → Delivery log. "Skipped" means no account is connected; "failed" shows the provider's reason. |
| Test email fails with 403 | The From address isn't verified with your provider. |
| Test text fails with 21608 / 21610 | Trial Twilio accounts can only text verified numbers, or the recipient replied STOP. |
