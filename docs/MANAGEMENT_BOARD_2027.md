# Run Nova Scotia — 2027 Management Board

At the Annual General Meeting (AGM), Run Nova Scotia members passed amendments to the Constitution and elected the **2027 Management Board**.

---

## Thank You & Welcome

### Thank You to Outgoing Board Members
- **Pam Dimock** — Thank you for serving as Registrar over the past four years. Keeping our membership lists up to date is no small task, and her organizational skills and efficiencies at our display booth will carry forward for years to come.
- **Christian Lehmann** — Thank you for your thoughtful input and contributions as a Member at Large helping keep Run Nova Scotia moving forward.

### Welcome New Board Members
We are excited to welcome four new volunteers to the 2027 Management Board:
- **Matthew Coady** *(Treasurer)*
- **Tara Thornton** *(Registrar)*
- **Madalyn Higgins** *(Statistician)*
- **Hudson Grimshaw-Surette** *(Member at Large)*

---

## 2027 Management Board Directory

### Executive Committee

| Role | Name |
| :--- | :--- |
| **Chair** | Kevin Terry |
| **Vice-Chair** | Beth Horne |
| **Treasurer** | Matthew Coady |
| **Secretary** | Sara Bowman |

### Program & Operations Coordinators

| Role | Name |
| :--- | :--- |
| **Road Race Series Coordinator** | Terrence Sooley |
| **Performance Series Coordinator** | Cate McCormick |
| **Registrar** | Tara Thornton |
| **Statistician** | Madalyn Higgins |
| **Sponsorship Coordinator** | Tom Boyce |
| **Volunteer and Communications Coordinator** | Katie Reynolds |
| **Marketing and PR Coordinator** | Tim Duguay |
| **Equipment Manager** | Nancy Holland |

### Members at Large

- Alex Hernandez
- Nic Robar
- Jack MacDonald
- Hudson Grimshaw-Surette

### Partner & Series Representatives

| Role | Name |
| :--- | :--- |
| **Athletics Nova Scotia Executive Director** | Anitra Stevens |
| **Youth Running Series Representative** | Leah Jabbour |

---

## Monthly Board Meetings

> **Schedule:** Second Monday of every month at **6:00 PM** on **Zoom**  
> **Who Can Attend:** All Run Nova Scotia members are welcome and invited to attend.

---

## Private Board Communications (Single Center of Control)

To protect volunteer board members from scrapers and spam, **no personal email addresses are published on the website or returned by the public API**.

- **Main Communication (`admin@...`):** General inquiries default to the main Run Nova Scotia inbox configured in `site_settings.contact_emails["general"]`.
- **Optional Coordinator Routing:** Direct contact on `community_board` is **optional**. Only board coordinators who have `contact_keys` and `contact_emails` configured in PocketBase Admin (for example, Katie Reynolds with `{"volunteer_management": "foo@bar.com"}`) display a direct **Contact** button and appear in the Contact modal selector; other board members stay private.
- **Unblurred for Admins, Hidden from Scrapers:** Email fields stay readable and unblurred in PocketBase Admin (`/_/`), while `pb_hooks/public_submissions.pb.js` (`onRecordEnrich`) strips them automatically from every public API response and resolves `resolved_email` server-side.
