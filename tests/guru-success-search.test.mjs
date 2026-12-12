import test from "node:test";
import assert from "node:assert/strict";
import {indexResource,rankGuruResources} from "../lib/guru/success-search.mjs";
const fixtures=[
  {
    "id": "referrals",
    "title": "Referral codes & rewards",
    "description": "Find your referral code and review activity.",
    "category": "Earnings",
    "tags": [
      "referrals"
    ],
    "keywords": [
      "invite a friend",
      "referral credit"
    ]
  },
  {
    "id": "payments",
    "title": "SitGuru-only payments and payout setup",
    "description": "Pay through SitGuru and set up Stripe payouts.",
    "category": "Payments",
    "tags": [
      "Stripe"
    ],
    "keywords": [
      "checkout",
      "payout",
      "billing"
    ]
  },
  {
    "id": "messages",
    "title": "SitGuru Messenger",
    "description": "Open your conversations with Pet Parents.",
    "category": "Communication",
    "tags": [
      "Messages"
    ],
    "keywords": [
      "inbox",
      "notification",
      "chime"
    ]
  },
  {
    "id": "pawreport",
    "title": "PawReport Live and live walk tracking",
    "description": "Track walks.",
    "category": "PawReport",
    "tags": [
      "GPS"
    ],
    "keywords": [
      "paw report",
      "walk tracking"
    ]
  },
  {
    "id": "forms",
    "title": "Forms and templates",
    "description": "Confirm care routines and access.",
    "category": "Forms",
    "tags": [
      "Care"
    ],
    "keywords": [
      "intake"
    ],
    "sections": [
      {
        "title": "Visit checklist",
        "body": "Confirm feeding instructions and veterinarian contacts."
      }
    ]
  },
  {
    "id": "wifi",
    "title": "Can’t Open SitGuru on Home Wi-Fi?",
    "description": "Troubleshoot home internet access.",
    "category": "Account",
    "tags": [
      "wifi"
    ],
    "keywords": [
      "blocked site"
    ]
  },
  {
    "id": "featured",
    "title": "Create a stronger profile",
    "description": "Upload a photo.",
    "category": "Profile Growth",
    "tags": [
      "profile"
    ],
    "keywords": [
      "bio"
    ],
    "featured": true
  }
];
const cases=[
  [
    "Where is my referral code?",
    "referrals"
  ],
  [
    "stripe payout",
    "payments"
  ],
  [
    "notif",
    "messages"
  ],
  [
    "inbox",
    "messages"
  ],
  [
    "pawrpeort",
    "pawreport"
  ],
  [
    "paw report",
    "pawreport"
  ],
  [
    "veterinarian contacts",
    "forms"
  ],
  [
    "Wi-Fi",
    "wifi"
  ],
  [
    "zebra spaceship",
    null
  ],
  [
    "how do I",
    null
  ]
];
const index=fixtures.map(indexResource);
for(const [query,expected] of cases){test(query,()=>assert.equal(rankGuruResources(index,query)[0]?.id||null,expected));}
