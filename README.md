# MedAbroad — Student Document System

Two official documents issued to a student who has secured admission, plus the
register that keeps their numbering straight.

| # | Document | What it proves |
|---|---|---|
| 1 | **Tax Invoice cum Receipt** | Fees received. GST-compliant under CGST Rule 46. |
| 2 | **Admission Confirmation Letter** | Admission secured through MedAbroad. Two pages, with a *To Whomsoever It May Concern* variant for education-loan officers. |

They are deliberately **not** combined — mixing a money receipt with an admission
claim weakens both legally.

---

## Running it

Open `index.html` in Chrome. Nothing to install, no internet needed (the web font
falls back gracefully offline).

1. **Add a student** — basics and fees, about fifteen fields.
2. Press **Invoice** or **Letter** on that student's row.
3. Fill two or three fields, then **Print → Save as PDF**.
4. Press **Record** to log the document and advance the number.

The student record is the single source of truth. A passport number typed once
appears identically on every document, so an invoice can never disagree with a
letter.

### How little you can get away with

Only what makes a document legally valid is required. Fill in the **Student**,
**Course** and **Fees** cards and both documents will print.

| | |
|---|---|
| **Student card** | name, father's name, mobile, email, address, city, PIN, state |
| **Course card** | university, country, course |
| **Fees card** | tuition/yr, hostel/yr, one-time charges, MedAbroad fee |
| **On the invoice** | payment reference, prepared by |
| **On the letter** | prepared by |

Everything else lives under **More details** and is genuinely optional —
**anything left blank is simply left off the document.** No passport number, and
the passport row disappears. No NEET details, and the whole Eligibility section
disappears along with its heading. No admission-letter reference, and the wording
shifts from *"has issued an Admission / Offer Letter dated …"* to *"has admitted
the above-named student"*. The document stays correct either way.

That said, a bank assessing an education loan will usually want the passport and
NEET details, and the NMC Eligibility Certificate process requires a qualified
NEET result. Skipping them is supported, not recommended.

---

## Before the first document goes out

Everything the client still owes is listed on the home page under
**Before you issue anything**, and comes from `config.js` — the only file that
should ever be edited.

**None of this blocks printing.** Anything still blank in `config.js` is left off
the document rather than printed as a gap — the letterhead drops the legal-name
line, the bank block disappears, the signature keeps its line but loses the typed
name. The documents stay valid: **CGST Rule 46 does not require bank details or a
typed signatory name**, and a proprietorship may invoice under its trade name.
The GSTIN and PAN, which are what legally identify the supplier, always print.

What *does* block printing is a `«blank»` in the per-document form — a student
with no address, or a receipt with no payment reference. Those make the document
wrong, not merely incomplete.

Still worth sending:

- [ ] **Legal name of the proprietor**, exactly as on the PAN card — the only one
      of these with any legal weight
- [ ] Bank account name, number, bank, branch, IFSC, UPI — convenience only
- [ ] Authorised signatory name — the signature and seal are what count
- [x] ~~Refund & cancellation policy~~ — confirmed 06 Aug 2026, see below
- [ ] **SAC code confirmed by the CA** — see below
- [ ] **Whether ₹1,74,999 includes GST** — see below

### The entity is a proprietorship

GSTIN `27CFUPM9100C1ZC` decodes as:

| | |
|---|---|
| `27` | Maharashtra — matches the Thane office |
| `CFUPM9100C` | PAN |
| 4th PAN character `P` | **Individual → proprietorship** |

The checksum validates. Because it is a proprietorship there is **no CIN and no
firm registration number**, so that field is absent by design — the original spec
assumed a company. On a tax invoice the *legal* name must be the proprietor's own
name; "MedAbroad" is the trade name and is what the student sees at the top.

### Two things the CA must confirm

**1. Is ₹1,74,999 inclusive of GST?** The charges sheet says "all-inclusive" and
"zero hidden fees", so the system currently treats it as **inclusive**:

| | Inclusive *(current)* | Exclusive |
|---|---|---|
| Taxable value | ₹1,48,304.24 | ₹1,74,999.00 |
| GST @ 18% | ₹26,694.76 | ₹31,499.82 |
| **Student pays** | **₹1,74,999** | **₹2,06,499** |

That is a ₹31,500 difference per student. Flip `priceIncludesGst` in `config.js`
if the CA disagrees.

**2. The SAC code.** Every line currently uses `9983` (other professional,
technical and business services). `999293` and `999299` are also plausible for
this category. Change `feeHeads[].sac` once confirmed and every future invoice
follows.

### Refund & cancellation

Confirmed by Dr. Megha Mahajan on 06 Aug 2026 and revised the same day. Printed on every invoice:

> The registration fee is refundable only if the student cancels within one month
> of registration. Thereafter no refund arises, and once the university has issued
> its admission letter no amount is refundable for any reason, including refusal
> of a visa. University fees are paid by the student directly to the university
> and are governed by that university's own refund rules.

Two things worth returning to when there is time:

**There is no signed Service Agreement.** So the policy has to live on the
invoice — which the student first sees *after* they have paid. That is weak if it
is ever disputed. **A one-page service agreement signed at registration would fix
it**, and would let the invoice go back to a short clause reference. Worth an hour
with a lawyer.

**The cut-off is early and absolute.** One month from registration, or the
university's admission letter — whichever comes first. After that nothing is
refundable for any reason, visa refusal included. That is now stated outright on
the invoice rather than left to be inferred, which is the right way round. Note
that blanket non-refund terms can still be challenged as unfair contract terms,
so the earlier point about getting a proper agreement signed matters more, not
less.

---

### Two ways to produce the PDF

Each document has two buttons, because an emailed PDF and a printed one are not
the same object:

| Button | Signature area | Use it for |
|---|---|---|
| **PDF for email** | "Verified by MedAbroad" mark — issue date, reference, and how to confirm it | Sending to a student, parent or bank |
| **Print & sign** | Seal box and a ruled line | Printing, signing by hand and stamping |

The verified mark is deliberately **not** an image of a signature. A reproduced
signature on an emailed PDF is worse than none — it can be lifted and reused on
anything.

Chrome takes its suggested PDF filename from the page title, so each mode names
the file after the document: `MA-TI-26-27-0003-ANJALI-verified.pdf`.

**One caveat on emailed tax invoices.** CGST Rule 46(q) wants a signature or a
digital signature. The verified mark is neither — it is a statement of origin,
which is common practice on Indian invoices but is not a DSC. If an auditor ever
presses on it, the clean answers are to apply a real digital signature
certificate to the PDF, or to send the signed-and-scanned version instead. The
admission letter is a business letter and carries no such requirement.

### Foreign-currency university fees

Russian and CIS universities quote tuition in their own currency. On the student's
**Fees** card, pick what the university quotes in (RUB, USD, KZT, GEL, AMD, KGS,
UZS) and give the rate; the letter then prints **both** the university's own
figure and the rupee equivalent, side by side, plus the rate and the date it was
taken. A loan officer cannot verify a rupee figure that appears from nowhere.

Our own service fee is never converted — it is quoted in rupees. **The tax
invoice never converts either**: CGST Rule 46 requires the taxable value in INR,
so a foreign currency there would break GST compliance.

Nothing is fetched live. A document must state the rate it actually used, and
must keep working offline, so staff type the rate for the day. Leaving the
currency on INR behaves exactly as before.

### Payment schedule on the receipt

The receipt carries the same five-stage ladder as the published Services &
Charges sheet, marked with where this student actually stands — stages already
invoiced show as **Paid**, the stage being paid now as **This receipt**, the rest
as **Pending**. It is read off the issue register, so it can never disagree with
what was actually issued.

Records created before this existed carry no stage information and simply show as
pending rather than inventing a fact.

### Staying on one page

An invoice charging all five stages runs about 45mm past A4, and a second page
carrying nothing but a signature looks like a mistake. So the sheet's content is
scaled down just far enough to fit — the same idea as a print dialog's *fit to
page*, but measured and applied automatically. The form says when it happened
and by how much. Nothing is ever removed to make room.

The floor is 72%. Below that it stops being readable, so the document is allowed
to run to a second page instead and the form says so.

Done with CSS `zoom` rather than `transform: scale()`. A transform only repaints —
the parent still reserves the unscaled height, the page break lands in the same
place, and the shrink achieves nothing. `zoom` shrinks the layout box too. Note
that under `zoom`, percentage widths already resolve in the zoomed coordinate
space; compensating them a second time pushes the right-hand column off the page.

The admission letter is a genuine two-pager and stays that way — each of its
sheets is fitted separately, so it can never become three.

---

## What the system works out for you

- **CGST + SGST or IGST**, chosen from the student's state against the Thane
  office. Karnataka student → IGST. Maharashtra student → CGST + SGST.
- **Amount in words** in the Indian system — lakh and crore, with paise.
- **Round off**, so the printed lines always add up to the printed total. CGST
  and SGST stay equal (as the law requires) and any stray paisa lands on the
  round-off line — a student quoted ₹9,999 pays exactly ₹9,999.
- **Balance outstanding**, summed from the register rather than typed. It counts
  only MedAbroad's own service fee — pure-agent money belongs to the university
  and must never inflate our outstanding balance.
- **Sequential numbering** — `MA/TI/26-27/0001`, `MA/ACL/26-27/0001`,
  `MA-2026-0001`. Restarts each 1 April, never skips, never reuses.

### Pure agent (CGST Rule 33) — normally unused

**Students pay the university directly** (confirmed 06 Aug 2026), so MedAbroad
never handles tuition and this block does not print. The admission letter now
says so explicitly, which is useful to a loan officer deciding where the money
goes.

It stays available for the exception. If you ever collect an application fee or
an invitation-letter charge on a university's behalf, tick *"this payment also
collects money for the university"* and the amounts print separately, outside the
taxable value, so **GST is never charged on the university's money**.

Rule 33 only holds if the student authorises the payment in writing, the amount
is shown separately (this block does that), and it is recovered **at actual cost
with no mark-up**. If any margin is taken on tuition, that margin is taxable and
belongs in the service table instead.

### The compliance guard

Before printing, the page is scanned for wording that would turn a service
dispute into a consumer case — *guaranteed*, *assured*, *100%*, *confirmed seat*,
*management quota*, *donation*, claims about FMGE/NExT or Indian licensure.

Negations pass. The disclaimer's *"gives no assurance of … licensure"* is read as
a denial, not a promise. The fixed disclaimer block is exempt; anything staff
type is not.

---

## Getting it onto a tablet or phone

**Easiest — open the link:**
`https://claude.ai/code/artifact/fb40c794-d0f8-4482-a08f-5eb2f5609561`

Private to the account unless shared from the page's share menu. Works on any
device with no file transfer, and browser storage behaves properly on a real web
origin (local files are unreliable on iOS). Republishing from the same source
keeps this URL.

**Or send the file — `medabroad-documents.html`**, one file, nothing else. The stylesheet, the
scripts, the config and the logo are all inside it, so it works on its own from
WhatsApp, email or a USB stick. Everything the multi-file version does, it does.

The other files are the *sources*. Sending one of those alone is what leaves the
layout broken, because it arrives without `config.js`, `lib.js`, `doc.css` and
the logo.

After changing anything in the sources, regenerate both outputs:

```
node build.js
```

That writes `medabroad-documents.html` (the file to send) and
`medabroad-artifact.html` (the hosted build — no doctype/head/body of its own,
because the host supplies those).

Both are assembled from the *same* head and body pieces. They are deliberately
not derived from each other: an earlier version cut the hosted build out of the
finished file with a regex, which swallowed the entire `<style>` block and
shipped a completely unstyled page. The build now asserts the stylesheet, the
font and the app container are all present, and fails loudly if not.

**Inter is embedded** in both, as a single variable woff2 (~63 KB base64). No
font CDN is involved, so neither build can silently fall back to a system face —
on the hosted page a CDN is blocked outright, and an emailed file has no
guarantee of internet. The one exception is ₹ (U+20B9), which Google does not
include in any Inter subset; it falls back to a system glyph, as it always did.

Never hand-edit `medabroad-documents.html` — the next build overwrites it.

**Each device keeps its own records.** Students and the register live in that
device's browser storage, so a tablet copy starts empty and its numbering runs
independently of the office machine. If two devices both issue invoices you will
get two `MA/TI/26-27/0001`s. Either issue from one machine only, or use *Back up
everything* on one and *Restore from backup* on the other.

---

## Files

| File | |
|---|---|
| `index.html` | Home — students, register, setup checklist |
| `student.html` | The one long form, filled in once per student |
| `tax-invoice.html` | Document 1 |
| `admission-letter.html` | Document 2 |
| **`config.js`** | **Entity, bank, fees, policy — the only file to edit** |
| `lib.js` | GST, numbering, register, guards. Leave alone. |
| `doc.css` | Shared A4 layout, tuned so a normal invoice is exactly one page |
| `assets/logo.png` | |
| `build.js` | Generates the single-file version — `node build.js` |
| `medabroad-documents.html` | **Generated.** The self-contained copy to send around |

---

## Backups — read this

**Students and the register live in this browser, on this computer.** Issue
documents from one machine, and press **Back up everything** to a shared drive
regularly. Clearing browser data wipes both the student records and the
numbering. *Restore from backup* merges and never overwrites what is already
there.

**Export CSV** produces the issue register for the accountant.

---

## Verified

- GST reconciles across all 124 combinations of stage, state and tax mode — the
  printed components always sum to the printed total, to the paisa.
- Amount-in-words checked against lakh, crore, paise and zero cases.
- Numbering advances, refuses reuse, and restarts on 1 April.
- Single-stage invoice prints as **one A4 page**; the letter as **two**.
- A longer invoice (full payment + pure agent) flows onto a second page and
  warns — content is never silently cropped.
- Compliance guard tested against real disclaimer wording and against
  deliberately non-compliant text.
- A student with **only the basics and fees** filled in produces a valid invoice
  and a valid two-page letter, with the optional sections cleanly omitted rather
  than left as gaps.
- Both documents print correctly from the **unfilled `config.js`** — no legal
  name, no bank details, no signatory name — with those blocks omitted and the
  GST figures untouched.
- The **single-file build** was tested alone in an empty folder: all four views
  load, the console is clean, and it prints a one-page invoice and a two-page
  letter with the logo intact.
- **Shrink-to-fit** holds an invoice charging all five stages — which lays out at
  340.8mm, well past A4 — on a single page at about 86%, with nothing cropped
  from any edge. Rendered at phone, tablet and desktop widths.

## Not built

**The optional QR verification code.** It needs a real `medabroad.in/verify`
endpoint to point at — a QR encoding nothing is theatre on a document a bank
relies on — and a hand-rolled encoder could not be scan-tested here. The written
verification block (reference number, email, phone) is in place and does the job.
Say the word once there is a verify URL and a phone to scan with.
