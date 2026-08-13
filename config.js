/* ============================================================================
   MedAbroad — Student Document System
   config.js  ·  THE ONLY FILE YOU NEED TO EDIT

   Anything wrapped in «guillemets» is still missing and must be filled in.
   The documents will refuse to print while a «placeholder» is still showing,
   so nothing half-finished can reach a student, a bank or an auditor.
   ========================================================================== */

window.MA_CONFIG = {

  /* -- Supplier -------------------------------------------------------------
     GSTIN 27CFUPM9100C1ZC decodes as:
       27         Maharashtra           (matches the Thane office)
       CFUPM9100C PAN
       4th char P Individual  ->  the registration is a PROPRIETORSHIP.
     A proprietorship has no CIN and no firm registration number, so that
     field is intentionally absent. On a tax invoice the LEGAL name is the
     proprietor's own name as printed on the PAN card; "MedAbroad" is the
     trade name and is what the student sees at the top of the page.        */
  entity: {
    tradeName:    'MedAbroad',
    legalName:    '«Proprietor full name exactly as on PAN — e.g. Megha Chandrakant Mahajan»',
    constitution: 'Proprietorship',
    gstin:        '27CFUPM9100C1ZC',
    pan:          'CFUPM9100C',

    addressLines: [
      'Office No. 6, Jyoti Co-operative Housing Society',
      'Gokhale Marg, behind McDonald’s, Naupada',
      'Thane West, Thane — 400602'
    ],
    state:     'Maharashtra',
    stateCode: '27',

    phone: '+91 98336 36194',
    email: 'info@medabroad.in',
    web:   'www.medabroad.in',

    logo: 'assets/logo.png'
  },

  /* -- Bank (printed on the invoice for future instalments) --------------- */
  bank: {
    accountName:   '«Account name as per bank records»',
    accountNumber: '«Account number»',
    bankName:      '«Bank name»',
    branch:        '«Branch»',
    ifsc:          '«IFSC»',
    upi:           '«UPI ID (optional — delete this line if not used)»'
  },

  /* -- Who signs --------------------------------------------------------- */
  signatory: {
    name:        '«Authorised signatory name»',
    designation: 'Proprietor',
    place:       'Thane, Maharashtra'
  },

  /* -- Fee schedule ------------------------------------------------------
     Taken verbatim from the "Services & Charges 2026" sheet.
     `stage` matches the 5-stage payment schedule on that sheet, so staff can
     pick a stage and have the invoice lines fill themselves in.

     IMPORTANT — SAC codes below are a DEFAULT, not advice. 9983 is "other
     professional, technical and business services". Your CA may prefer
     999293 (commercial training & coaching) or a 9985 support-services code.
     Change `sac` here once the CA confirms and every future invoice follows. */
  feeHeads: [
    { id: 'reg',  stage: 1, amount:  9999, sac: '9983',
      label: 'Registration — student profile creation, eligibility assessment and counselling',
      trigger: 'At registration' },

    { id: 'adm',  stage: 2, amount: 15000, sac: '9983',
      label: 'Admission facilitation — university application preparation, submission and follow-up',
      trigger: 'On admission letter' },

    { id: 'doc',  stage: 3, amount: 60000, sac: '9983',
      label: 'Documentation & legalisation assistance',
      trigger: 'On document submission',
      sub: [
        'Apostille and affidavit notarisation of all documents',
        'Document translation and legalisation through MEA',
        'MEA registration (Ministry of External Affairs, India)',
        'Travel insurance arrangement'
      ] },

    { id: 'visa', stage: 4, amount: 60000, sac: '9983',
      label: 'Visa & embassy processing assistance',
      trigger: 'On visa invitation',
      sub: [
        'Obtaining visa invitation letter from the university',
        'Visa appointment scheduling',
        'Visa application assistance',
        'Visa stamping at the respective embassy in India'
      ] },

    { id: 'cons', stage: 5, amount: 30000, sac: '9983',
      label: 'Consultancy service charge — end-to-end case management to departure',
      trigger: 'When ready to fly' }
  ],

  /* -- Is ₹1,74,999 inclusive of GST or does GST sit on top? --------------
     The charges sheet says "all-inclusive" and "zero hidden fees", so the
     default here is INCLUSIVE: ₹1,74,999 is what the student actually pays
     and ₹26,694.76 of it is GST. Switch to false only if your CA says the
     quoted price is pre-tax — that changes what every student pays to
     ₹2,06,498.82, so do not flip it casually.                              */
  priceIncludesGst: true,
  gstRate: 18,

  /* -- Complimentary inclusions (shown, never priced) --------------------
     Listed on the invoice as included-at-no-charge rather than as a discount
     line. A discount line would need its own GST treatment; an inclusion
     does not.                                                              */
  mentorship: {
    label: 'Mentorship Programme — 1 year, 1-on-1 doctor guidance',
    listValue: 45000,
    note: 'Included at no charge'
  },

  inclusions: [
    'Airport pickup & drop — airport to university',
    'Forex card / USD exchange assistance',
    'Travel assistance',
    'Pre-departure assistance',
    'Police registration',
    'Immigration clearance',
    'University campus assistance',
    'Bank account opening',
    'Local SIM card setup'
  ],

  /* -- Pure agent heads (CGST Rule 33) ------------------------------------
     NORMALLY UNUSED. Confirmed 06 Aug 2026: the student pays the university
     DIRECTLY, so MedAbroad never handles tuition and there is nothing to keep
     out of the taxable value. The tick-box on the invoice stays off, and this
     block does not print.

     It is kept for the exception — if you ever do collect an application fee
     or an invitation-letter charge on a university's behalf, tick the box and
     the amounts print separately, outside the taxable value.

     Rule 33 only holds if all of the following are true, so keep the proof:
       · the student authorises MedAbroad in writing to pay the university
       · the amount is shown separately on the invoice (this block does that)
       · it is recovered at actual cost with no mark-up whatsoever
     If any margin is taken, that margin is taxable and belongs in the service
     table above instead.                                                    */
  pureAgentHeads: [
    { id: 'univ_app',  label: 'University application fee (paid to {UNIV})' },
    { id: 'tuition_1', label: 'Tuition fee — Year 1 (remitted to {UNIV})' },
    { id: 'invite',    label: 'Invitation letter / university registration charges' },
    { id: 'hostel_1',  label: 'Hostel & accommodation — Year 1 (remitted to {UNIV})' }
  ],

  /* -- Currencies the university may quote in ------------------------------
     Universities in Russia and the CIS quote tuition in their own currency,
     so staff enter the university's figure as-is and give the rate. The
     letter prints both the original amount and the rupee conversion, plus
     the rate and the date it was taken — a loan officer cannot verify a
     rupee figure that appears from nowhere.

     The TAX INVOICE is always in rupees. CGST Rule 46 requires the taxable
     value in INR, so no conversion happens there.

     `perUnit` is only a starting hint for the form; staff type the real rate
     for the day. Nothing is fetched live — a document must state the rate it
     actually used, and must keep working offline. */
  currencies: [
    { code: 'INR', symbol: '₹',    name: 'Indian Rupee',        perUnit: 1 },
    { code: 'RUB', symbol: '₽',    name: 'Russian Rouble',      perUnit: 1.10 },
    { code: 'USD', symbol: '$',    name: 'US Dollar',           perUnit: 88 },
    { code: 'KGS', symbol: 'с',    name: 'Kyrgyzstani Som',     perUnit: 1.00 },
    { code: 'KZT', symbol: '₸',    name: 'Kazakhstani Tenge',   perUnit: 0.17 },
    { code: 'GEL', symbol: '₾',    name: 'Georgian Lari',       perUnit: 32 },
    { code: 'AMD', symbol: '֏',    name: 'Armenian Dram',       perUnit: 0.22 },
    { code: 'UZS', symbol: 'soʻm', name: 'Uzbekistani Som',     perUnit: 0.007 }
  ],

  /* -- Countries served (university is free text — type anything) --------- */
  countries: ['Russia', 'Kyrgyzstan', 'Georgia', 'Armenia', 'Kazakhstan', 'Uzbekistan', 'Philippines', 'Bangladesh', 'Nepal'],

  courses: [
    'MBBS',
    'MD (Physician) — equivalent to MBBS',
    'General Medicine (MBBS equivalent)'
  ],

  /* -- Policy text ------------------------------------------------------- */
  policy: {
    /* There is no signed Service Agreement, so the invoice has to carry the
       policy itself — pointing at a document that does not exist is worse than
       saying nothing. Confirmed by Dr. Megha Mahajan, 06 Aug 2026: refundable
       only while the registration fee is the only amount paid; visa refusal and
       university rejection are treated the same as cancellation.

       NOTE: because there is no agreement signed at registration, the student
       first sees these terms on an invoice issued AFTER they have paid. That is
       weak if it is ever disputed. A one-page service agreement signed at
       registration would fix it — see README. */
    refundClause: 'The registration fee is refundable only if the student cancels within one month of registration. Thereafter no refund arises, and once the university has issued its admission letter no amount is refundable for any reason, including refusal of a visa. University fees are paid by the student directly to the university and are governed by that university’s own refund rules.',

    declaration: 'We declare that this invoice shows the actual price of the services described and that all particulars stated are true and correct.',

    jurisdiction: 'Subject to Thane, Maharashtra jurisdiction.',

    reverseCharge: 'No',

    verificationNote: 'The authenticity of this letter may be verified by writing to {EMAIL} or calling {PHONE}, quoting the reference number above.'
  },

  /* -- Numbering --------------------------------------------------------- */
  numbering: {
    invoicePrefix: 'MA/TI',   /* MA/TI/26-27/0001  — max 16 chars, Rule 46(b) */
    letterPrefix:  'MA/ACL',  /* MA/ACL/26-27/0001                            */
    creatorPrefix: 'MA/CCA',  /* MA/CCA/26-27/0001 — content creator agreement */
    studentPrefix: 'MA',      /* MA-2026-0147                                 */
    pad: 4
  },

  /* -- Content creator agreements -----------------------------------------
     NOT a "bond". A bond implies a penalty for leaving early, and Section 27
     of the Contract Act makes those largely unenforceable as restraint of
     trade. This is a fixed-term service contract, which does the same job and
     actually holds.

     TDS: NOT deducted. Under the provisos to Sections 194C and 194J, an
     individual or HUF payer is only required to deduct where their turnover in
     the preceding financial year exceeded Rs 1 crore (business) or Rs 50 lakh
     (profession). MedAbroad is a proprietorship below that threshold, so no
     deduction obligation arises on a Rs 1.1 lakh engagement, and Section 194M
     does not bite either (it starts at Rs 50 lakh a year to one contractor).
     Confirmed with Yoga 07-Aug-2026. Revisit if turnover crosses the audit
     threshold — the obligation begins the following financial year.        */
  creator: {
    deductTds: false,
    defaultVideosPerMonth: 4,
    defaultMonths: 11,
    defaultNetMonthly: 10000,

    /* She may see student names, phone numbers and admission details. */
    confidentiality: true,

    /* Where she sends people who DM her. Give her a DEDICATED number or link
       rather than the main one — otherwise there is no way to tell which
       enquiries her videos actually produced, and no way to judge whether the
       spend worked. Falls back to the main phone if left blank. */
    leadChannel: '',

    /* Hours she has to pass an enquiry on. MBBS-abroad leads are seasonal and
       a week-old lead is usually dead. */
    leadForwardHours: 24,

    /* The reply she sends. Deliberately short: she is a creator, not a
       counsellor, and every substantive answer she gives is a representation
       MedAbroad has to stand behind. */
    leadReply: 'Thanks for reaching out! I make content for MedAbroad — they handle the actual counselling and can answer this properly. Message them here: {CHANNEL}. Good luck!',

    /* Captured only to pass on. Nothing more, and nothing kept. */
    leadCapture: ['Name', 'City', 'NEET status — appeared / qualified / not yet'],

    leadNeverDo: [
      'quote a fee, a discount or a payment schedule',
      'say whether someone will or will not get admission',
      'comment on any university’s NMC, MoE or approval status',
      'advise on visas, the NMC Eligibility Certificate or FMGE / NExT',
      'compare MedAbroad with another consultancy',
      'post, screenshot or repost any student’s message or details'
    ],

    /* Same compliance rules as every other MedAbroad document — an influencer
       promising a guaranteed seat creates the liability, but MedAbroad wears
       it. These are quoted verbatim into the agreement. */
    prohibitedClaims: [
      'that admission to any university is guaranteed, assured or confirmed',
      'any promise or prediction about passing FMGE, NExT or any Indian licensing examination',
      'any claim of registration with the National Medical Commission or any State Medical Council',
      'any reference to donations, management quota or capitation',
      'any comparison naming or disparaging another consultancy',
      'any figure, ranking or approval status not supplied in writing by MedAbroad'
    ]
  },

  /* -- Compliance lint ---------------------------------------------------
     Scanned against the rendered page before printing. Rule 1 of the spec:
     "guaranteed admission" turns a service dispute into a consumer case. */
  bannedPhrases: [
    'guarantee', 'guaranteed', 'guarantees', 'assured', 'assurance',
    '100%', 'sure shot', 'sure-shot', 'confirmed seat', 'confirm seat',
    'direct admission', 'donation', 'management quota',
    'licensure', 'will pass', 'pass fmge', 'clear fmge', 'crack fmge',
    'registration with nmc is assured', 'job guarantee', 'placement guarantee'
  ],

  /* -- GST state codes (Place of Supply drives CGST+SGST vs IGST) --------- */
  states: [
    ['01','Jammu & Kashmir'], ['02','Himachal Pradesh'], ['03','Punjab'],
    ['04','Chandigarh'], ['05','Uttarakhand'], ['06','Haryana'],
    ['07','Delhi'], ['08','Rajasthan'], ['09','Uttar Pradesh'],
    ['10','Bihar'], ['11','Sikkim'], ['12','Arunachal Pradesh'],
    ['13','Nagaland'], ['14','Manipur'], ['15','Mizoram'],
    ['16','Tripura'], ['17','Meghalaya'], ['18','Assam'],
    ['19','West Bengal'], ['20','Jharkhand'], ['21','Odisha'],
    ['22','Chhattisgarh'], ['23','Madhya Pradesh'], ['24','Gujarat'],
    ['26','Dadra & Nagar Haveli and Daman & Diu'], ['27','Maharashtra'],
    ['29','Karnataka'], ['30','Goa'], ['31','Lakshadweep'],
    ['32','Kerala'], ['33','Tamil Nadu'], ['34','Puducherry'],
    ['35','Andaman & Nicobar Islands'], ['36','Telangana'],
    ['37','Andhra Pradesh'], ['38','Ladakh'], ['97','Other Territory']
  ],

  sacOptions: [
    ['9983',   '9983 — Other professional, technical & business services'],
    ['999293', '999293 — Commercial training & coaching services'],
    ['998596', '998596 — Events, exhibitions & other support services'],
    ['999299', '999299 — Other education & training support services']
  ]
};
