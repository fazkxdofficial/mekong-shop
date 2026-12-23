'use strict';
/**
 * Mekong Shop storefront — vanilla JS SPA (no build step, no framework).
 * Khmer is the default language; the EN button switches to English.
 * All routes are real URLs (History API); the server serves index.html for them.
 */
(function () {
  // ══════════════════════════════════════════════════════════
  //  i18n
  // ══════════════════════════════════════════════════════════
  const I18N = {
    km: {
      // nav / common
      home: 'ទំព័រដើម',
      robux: 'Robux',
      giftCard: 'Gift Card',
      keysTitle: 'Key & Software',
      trackShort: 'តាមដាន',
      retry: 'ព្យាយាមម្តងទៀត',
      pageNotFound: 'រកមិនឃើញទំព័រនេះទេ',
      demoBadge: 'DEMO — គ្មានការបង់លុយពិត',
      liveBadge: 'ABA KHQR · 24/7',
      demoNote: 'Demo mode — ការបង់ប្រាក់គឺសាកល្បង។ គ្មានលុយពិតត្រូវកាត់ទេ។',
      // home
      tagline: 'ទិញងាយស្រួល ទទួលបានរហ័ស',
      heroSub: 'Robux, Mobile Legends, Free Fire, Rules of Survival, Gift Card និង Key — បង់តាម ABA KHQR ទទួលបានស្វ័យប្រវត្តិ 24/7។',
      saleOff: 'បញ្ចុះតម្លៃ {pct}%',
      saleEnds: 'សល់ {t}',
      stockIn: 'មានស្តុក',
      stockPre: 'Pre-order',
      stockOut: 'អស់ស្តុក',
      stockLeft: 'សល់ {n} R$',
      payNote: 'បង់តាម ABA KHQR · ចូលស្វ័យប្រវត្តិ',
      services: 'សេវាកម្មទាំងអស់',
      from: 'ចាប់ពី',
      rSub: 'ផ្ញើតាម Username · ចូលស្វ័យប្រវត្តិ',
      gSub: 'ទិញកូដ · ទទួលភ្លាមក្រោយបង់',
      kSub: 'ទិញ Key · ទទួលភ្លាម',
      mlSub: 'បញ្ចូល Diamond ភ្លាមៗ តាម User ID',
      rosSub: 'បញ្ចូល Diamond ភ្លាមៗ តាម Player ID',
      ffSub: 'បញ្ចូល Diamond ភ្លាមៗ តាម Player ID',
      trackTitle: 'តាមដានការបញ្ជាទិញ',
      trackSub: 'មើលស្ថានភាព order របស់អ្នក',
      howTitle: 'របៀបទិញ',
      how1: 'ជ្រើសសេវា និងបញ្ចូលព័ត៌មាន',
      how2: 'ស្កេន QR បង់តាម ABA KHQR',
      how3: 'ទទួលបានភ្លាមៗតាមរយៈ Username / ID',
      faq: 'សំណួរញឹកញាប់',
      q1: 'Robux ចូលក្នុងរយៈពេលប៉ុន្មាន?',
      a1: 'ផ្ញើស្វ័យប្រវត្តិក្រោយបង់រួច ជាធម្មតាក្នុងប៉ុន្មាននាទី។ អ្នកមើលបានក្នុង «តាមដានការបញ្ជាទិញ»។',
      q2: 'Gift Card ប្រើយ៉ាងម៉េច?',
      a2: 'ចូល roblox.com/redeem → login → បិទភ្ជាប់កូដ → ចុច Redeem។',
      q3: 'បង់រួច តែមិនទាន់ទទួល?',
      a3: 'ផ្ញើលេខ order មក admin តាម Telegram យើងពិនិត្យឲ្យភ្លាម។',
      q4: 'គណនីមួយទទួល Robux បានប៉ុន្មាន?',
      a4: 'Roblox អនុញ្ញាតអតិបរមា 5,000 R$ ក្នុង 24 ម៉ោង សម្រាប់គណនីមួយ។',
      reviews: 'មតិយោបល់អតិថិជន',
      help247: 'ជំនួយ 24/7 តាម Telegram',
      helpSub: 'សួរ ឬរាយការណ៍បញ្ហា — ឆ្លើយតបលឿន',
      tgSupport: 'ជួយក្នុង Telegram',
      rights: '© 2026 Mekong Shop · ទិញ Robux, Gift Card និង Key',

      // Robux view
      vRobuxTitle: 'ទិញ Robux',
      s1: '1 · Username Roblox',
      uLabel: 'ឈ្មោះ Roblox (មិនមែនឈ្មោះបង្ហាញ)',
      uPh: 'ឧ. CoolKid123',
      check: 'ពិនិត្យ',
      checking: 'កំពុងពិនិត្យ…',
      found: 'រកឃើញ — ត្រឹមត្រូវ',
      badUser: 'Username មិនត្រឹមត្រូវ (3–20 តួ អក្សរ លេខ _)',
      notFound: 'រកមិនឃើញ username នេះទេ',
      demoTag: 'demo',
      whereUser: 'រកឈ្មោះ Roblox របស់អ្នកនៅឯណា?',
      whereUserA: 'បើក Roblox → ចុចរូប Profile → ឈ្មោះនៅក្រោយ @ គឺ username (ឧ. @CoolKid123)។ កុំដាក់ឈ្មោះបង្ហាញ (Display name)។',
      s2: '2 · ជ្រើសចំនួន',
      custom: 'ឬដាក់ចំនួនផ្សេង ({min} – {max} R$)',
      customPh: 'ចំនួន R$',
      customHint: 'ដាក់ចំនួនពី {min} ដល់ {max} R$',
      priceEq: '= {p}',
      limit: 'គណនី Roblox មួយទទួលបានអតិបរមា 5,000 R$ ក្នុង 24 ម៉ោង',
      addToOrder: 'បន្ថែមទៅ Order',
      added: 'បានបន្ថែមទៅ order',
      updated: 'បានកែប្រែចំនួនសម្រាប់ username នេះ',
      cart: 'Order របស់អ្នក',
      cartEmpty: 'ជ្រើសចំនួនខាងលើ ហើយចុច «បន្ថែមទៅ Order»',
      remove: 'លុប',
      total: 'សរុប',
      s3: '3 · បង់តាម',
      scanInstant: 'ស្កេន QR ហើយបង់ — ចូលស្វ័យប្រវត្តិ',
      buyNow: 'ទិញឥឡូវ',
      creating: 'កំពុងបង្កើត order…',
      maxItems: 'អតិបរមា 5 usernames ក្នុង order មួយ',
      needUser: 'សូមពិនិត្យ username ជាមុនសិន',

      // Game view
      gameSub: 'បញ្ចូល Diamond ភ្លាមៗ តាម User ID',
      s1Game: '1 · ព័ត៌មានអ្នកលេង',
      uidLabel: 'User ID',
      zoneLabel: 'Zone ID',
      uidPh: 'ឧ. 123456789',
      zonePh: 'Zone ID',
      lookupId: 'ពិនិត្យ ID',
      checkingId: 'កំពុងពិនិត្យ…',
      badId: 'User ID មិនត្រឹមត្រូវ',
      badZone: 'Zone ID មិនត្រឹមត្រូវ',
      notFoundPlayer: 'រកមិនឃើញអ្នកលេងនេះទេ',
      whereId: 'រក User ID នៅឯណា?',
      whereIdA: 'បើកហ្គេម → ចុចរូប Profile → User ID និង Zone ID ស្ថិតនៅក្រោមឈ្មោះរបស់អ្នក។',
      choosePack: 'ជ្រើសកញ្ចប់',
      noPacks: 'មិនទាន់មានកញ្ចប់នេះទេ',
      needCheckId: 'សូមពិនិត្យ ID ជាមុនសិន',
      qty: 'ចំនួន',

      // Keys / gift
      giftPick: 'ជ្រើសកាត',
      keyPick: 'ជ្រើស Key',
      giftUserLabel: 'ឈ្មោះ Roblox (ស្រេចចិត្ត)',
      giftUserSub: 'ភ្ជាប់ជាមួយ order ដើម្បីឲ្យ admin ជួយបានលឿន',
      giftUserPh: 'ឧ. CoolKid123',
      stockLeftN: 'សល់ {n}',
      none: 'មិនទាន់មានទេ',
      unavailable: 'អស់ស្តុក',
      pickProduct: 'សូមជ្រើសផលិតផលខាងលើ',
      s2Checkout: '2 · បញ្ជាទិញ',

      // Order view
      oTitle: 'Order',
      orderNo: 'លេខ Order',
      payT: 'បង់តាម KHQR',
      scan: 'ស្កេនដោយកម្មវិធីធនាគារណាមួយ',
      openBank: 'បើកកម្មវិធីធនាគារ',
      left: 'នៅសល់',
      waitPay: 'កំពុងរង់ចាំការបង់ប្រាក់…',
      demoTitle: 'Demo mode — គ្មានលុយពិតទេ។ ចុចដើម្បីសាកបង់ប្រាក់ជោគជ័យ៖',
      fakePay: 'ធ្វើពុតថាបានបង់ (test)',
      cancel: 'បោះបង់',
      expired: 'QR ផុតកំណត់ — មិនទាន់បានបង់',
      expiredSub: 'គ្មានការបង់ប្រាក់ទេ។ អ្នកអាចបង្កើត QR ថ្មីបាន។',
      sending: 'កំពុងផ្ញើ Robux…',
      sendingGame: 'កំពុងបញ្ចូល Diamond…',
      sendingKey: 'កំពុងបង្កើតកូដ…',
      sendingP: 'សូមរង់ចាំបន្តិច — អាចបិទទំព័រនេះបាន',
      deliveredRobux: 'Robux បានចូលហើយ!',
      deliveredGame: 'Diamond បានចូលហើយ!',
      deliveredGift: 'បង់រួច — នេះជាកូដរបស់អ្នក',
      deliveredKey: 'បង់រួច — នេះជា Key របស់អ្នក',
      checkRb: 'សូមពិនិត្យក្នុង Roblox',
      checkGame: 'សូមពិនិត្យក្នុងហ្គេមរបស់អ្នក',
      keepLink: 'រក្សា link នេះទុក ដើម្បីមើលកូដម្តងទៀត',
      yourCodes: 'កូដរបស់អ្នក',
      copy: 'Copy',
      copied: 'បាន Copy',
      how: 'របៀបប្រើ',
      st1: 'ចូល roblox.com/redeem ហើយ login',
      st2: 'បិទភ្ជាប់កូដ ហើយចុច Redeem',
      st3: 'Robux ចូលគណនីរបស់អ្នក',
      keep: 'កុំផ្ញើកូដនេះទៅអ្នកណា។ រក្សា link order នេះទុក ដើម្បីបើកមើលម្តងទៀត។',
      details: 'ព័ត៌មានលម្អិត',
      failed: 'Order បរាជ័យ',
      failedSub: 'ការបង់ប្រាក់របស់អ្នកបានទទួល តែមានបញ្ហាក្នុងការផ្ញើ។ សូមទាក់ទង admin ជាមួយលេខ order។',
      cancelled: 'Order ត្រូវបានបោះបង់',
      cancelledSub: 'គ្មានការបង់ប្រាក់ទេ។ អ្នកអាចបង្កើត order ថ្មីបាន។',
      orderNotFound: 'រកមិនឃើញ order នេះទេ',
      orderNotFoundSub: 'សូមពិនិត្យ link ម្តងទៀត។',
      again: 'ទិញម្តងទៀត',
      payAgain: 'បង្កើត QR ថ្មី',
      contactSupport: 'ទាក់ទង Admin',
      reordering: 'កំពុងបង្កើត order ថ្មី…',
      feedbackTitle: 'ចូលចិត្តសេវាមែនទេ?',
      feedbackSub: 'មតិរបស់អ្នកជួយយើងកែលម្អ',
      fbChips: ['⚡ លឿនណាស់', '😊 ងាយស្រួល', '💯 តម្លៃល្អ', '🤝 ទុកចិត្តបាន'],
      fbPh: 'សរសេរបន្ថែម… (ស្រេចចិត្ត)',
      fbSend: 'ផ្ញើមតិ',
      fbSending: 'កំពុងផ្ញើ…',
      fbThanks: 'អរគុណសម្រាប់មតិ! 🙏',
      fbErr: 'សូមសរសេរយ៉ាងតិច 2 តួ',
      pollErr: 'ការតភ្ជាប់មានបញ្ហា — កំពុងព្យាយាមម្តងទៀត…',
      statusPending: 'រង់ចាំបង់ប្រាក់',
      statusProcessing: 'កំពុងដំណើរការ',
      statusDelivered: 'រួចរាល់',
      statusFailed: 'បរាជ័យ',
      statusCancelled: 'បានបោះបង់',
      statusExpired: 'ផុតកំណត់',

      // Check view
      checkSub: 'ស្វែងរកតាម Roblox username + ចំនួន Robux ឬមើល order ដែលបានរក្សាទុកនៅលើទូរស័ព្ទនេះ',
      trackByUser: 'ស្វែងរកតាម Username',
      user: 'Username',
      trackUserPh: 'ឧ. CoolKid123',
      robuxAmount: 'ចំនួន Robux',
      robuxAmountPh: 'ឧ. 100',
      searchBtn: 'ស្វែងរក',
      searching: 'កំពុងស្វែងរក…',
      searchEmpty: 'រកមិនឃើញ order ទេ',
      searchResult: 'លទ្ធផល',
      myOrders: 'Order នៅលើទូរស័ព្ទនេះ',
      noOrders: 'មិនទាន់មាន order នៅលើទូរស័ព្ទនេះ។ សាកទិញអ្វីមួយសិន។',
      saved: 'Order របស់អ្នករក្សាទុកនៅលើទូរស័ព្ទនេះ',

      // Chat
      chatTitle: 'ជំនួយអតិថិជន',
      chatOnline: '● អនឡាញ 24/7',
      chatPh: 'សរសេរសារ…',
      chatRate: 'វាយតម្លៃ',
      chatRateTitle: 'វាយតម្លៃការគាំទ្រ',
      chatThanks: 'អរគុណ! 🌟',
      chatErr: 'ផ្ញើមិនបាន — សាកម្ដងទៀត',
      chatAdmin: 'Admin',
      chatBot: 'Auto',

      // errors
      err_bad_user: 'Username មិនត្រឹមត្រូវ (3–20 តួ អក្សរ លេខ _)',
      err_bad_amount: 'ចំនួនមិនត្រឹមត្រូវ (10 – 5,000 R$)',
      err_out_of_stock: 'អស់ស្តុក — សូមសាកម្ដងទៀតពេលក្រោយ',
      err_unavailable: 'កញ្ចប់នេះមិនអាចប្រើបានទេ',
      err_dup: 'Username នេះមានក្នុង order រួចហើយ',
      err_not_found: 'រកមិនឃើញទេ',
      err_bad_game: 'ហ្គេមនេះមិនត្រឹមត្រូវ',
      err_bad_pack: 'កញ្ចប់មិនត្រឹមត្រូវ',
      err_bad_id: 'User ID មិនត្រឹមត្រូវ',
      err_bad_zone: 'Zone ID មិនត្រឹមត្រូវ',
      err_bad_product: 'ផលិតផលមិនត្រឹមត្រូវ',
      err_not_cancellable: 'Order នេះមិនអាចបោះបង់បានទេ (បានបង់រួច)',
      err_order_expired: 'QR ផុតកំណត់ — មិនទាន់បានបង់',
      err_not_payable: 'Order នេះមិនអាចបង់បានទេ',
      err_rate_limited: 'ច្រើនពេក — សាកម្ដងទៀតក្រោយ ១ នាទី',
      err_network: 'គ្មានការតភ្ជាប់ — សូមពិនិត្យ internet',
      err_payment_unavailable: 'ប្រព័ន្ធបង់ប្រាក់មិនអាចប្រើបានទេ — សាកម្ដងទៀត',
      err_feedback_already: 'បានផ្ញើមតិរួចហើយ',
      err_bad_feedback: 'សូមសរសេរយ៉ាងតិច 2 តួ',
      err_default: 'មានបញ្ហា — សូមសាកម្ដងទៀត',
    },

    en: {
      home: 'Home',
      robux: 'Robux',
      giftCard: 'Gift Card',
      keysTitle: 'Keys & Software',
      trackShort: 'Track',
      retry: 'Try again',
      pageNotFound: 'Page not found',
      demoBadge: 'DEMO — no real payments',
      liveBadge: 'ABA KHQR · 24/7',
      demoNote: 'Demo mode — payments are simulated. No real money is charged.',
      tagline: 'Easy to buy, fast to receive',
      heroSub: 'Robux, Mobile Legends, Free Fire, Rules of Survival, gift cards and keys — pay with ABA KHQR and get automatic delivery 24/7.',
      saleOff: '{pct}% OFF',
      saleEnds: 'ends in {t}',
      stockIn: 'In stock',
      stockPre: 'Pre-order',
      stockOut: 'Out of stock',
      stockLeft: '{n} R$ left',
      payNote: 'Pay with ABA KHQR · automatic delivery',
      services: 'All services',
      from: 'from',
      rSub: 'Send by username · automatic',
      gSub: 'Buy a code · instant after paying',
      kSub: 'Buy a key · instant',
      mlSub: 'Instant Diamond top-up by User ID',
      rosSub: 'Instant Diamond top-up by Player ID',
      ffSub: 'Instant Diamond top-up by Player ID',
      trackTitle: 'Track your order',
      trackSub: 'Check your order status',
      howTitle: 'How it works',
      how1: 'Pick a service and enter your details',
      how2: 'Scan the QR and pay with ABA KHQR',
      how3: 'Delivered automatically to your username / ID',
      faq: 'Questions',
      q1: 'How fast do Robux arrive?',
      a1: 'They are sent automatically once you pay, usually within minutes. Follow it under “Track your order”.',
      q2: 'How do I use a gift card?',
      a2: 'Go to roblox.com/redeem → log in → paste the code → tap Redeem.',
      q3: 'I paid but got nothing?',
      a3: 'Send your order number to admin on Telegram and we check it right away.',
      q4: 'How many Robux can one account receive?',
      a4: 'Roblox allows at most 5,000 R$ per account in 24 hours.',
      reviews: 'Customer reviews',
      help247: '24/7 help on Telegram',
      helpSub: 'Questions or problems — we reply fast',
      tgSupport: 'Chat on Telegram',
      rights: '© 2026 Mekong Shop · Robux, gift cards and keys',

      vRobuxTitle: 'Buy Robux',
      s1: '1 · Roblox username',
      uLabel: 'Roblox username (not the display name)',
      uPh: 'e.g. CoolKid123',
      check: 'Check',
      checking: 'Checking…',
      found: 'Found — correct',
      badUser: 'Invalid username (3–20 letters, digits, _)',
      notFound: 'Username not found',
      demoTag: 'demo',
      whereUser: 'Where do I find my username?',
      whereUserA: 'Open Roblox → tap your profile → the name after @ is your username (e.g. @CoolKid123). Not the display name.',
      s2: '2 · Choose an amount',
      custom: 'Or type another amount ({min} – {max} R$)',
      customPh: 'Robux amount',
      customHint: 'Enter {min} to {max} R$',
      priceEq: '= {p}',
      limit: 'One Roblox account can receive at most 5,000 R$ in 24 hours',
      addToOrder: 'Add to order',
      added: 'Added to order',
      updated: 'Updated the amount for this username',
      cart: 'Your order',
      cartEmpty: 'Pick an amount above and tap “Add to order”',
      remove: 'Remove',
      total: 'Total',
      s3: '3 · Pay with',
      scanInstant: 'Scan the QR and pay — delivered automatically',
      buyNow: 'Buy now',
      creating: 'Creating order…',
      maxItems: 'Up to 5 usernames per order',
      needUser: 'Check the username first',

      gameSub: 'Instant Diamond top-up by User ID',
      s1Game: '1 · Player details',
      uidLabel: 'User ID',
      zoneLabel: 'Zone ID',
      uidPh: 'e.g. 123456789',
      zonePh: 'Zone ID',
      lookupId: 'Check ID',
      checkingId: 'Checking…',
      badId: 'Invalid user ID',
      badZone: 'Invalid zone ID',
      notFoundPlayer: 'Player not found',
      whereId: 'Where do I find my User ID?',
      whereIdA: 'Open the game → tap your profile → your User ID (and Zone ID, if shown) is under your name.',
      choosePack: 'Choose a pack',
      noPacks: 'No packs available',
      needCheckId: 'Check the ID first',
      qty: 'Quantity',

      giftPick: 'Choose a card',
      keyPick: 'Choose a key',
      giftUserLabel: 'Roblox username (optional)',
      giftUserSub: 'Attach it to your order so support can help faster',
      giftUserPh: 'e.g. CoolKid123',
      stockLeftN: '{n} left',
      none: 'Nothing here yet',
      unavailable: 'Sold out',
      pickProduct: 'Pick a product above',
      s2Checkout: '2 · Checkout',

      oTitle: 'Order',
      orderNo: 'Order number',
      payT: 'Pay with KHQR',
      scan: 'Scan with any banking app',
      openBank: 'Open banking app',
      left: 'Time left',
      waitPay: 'Waiting for payment…',
      demoTitle: 'Demo mode — no real money. Tap to simulate a successful payment:',
      fakePay: 'Simulate payment (demo)',
      cancel: 'Cancel',
      expired: 'QR expired — not paid',
      expiredSub: 'No payment was taken. You can create a new QR.',
      sending: 'Sending Robux…',
      sendingGame: 'Topping up…',
      sendingKey: 'Preparing your code…',
      sendingP: 'Please wait a moment — you can close this page',
      deliveredRobux: 'Robux delivered!',
      deliveredGame: 'Top-up delivered!',
      deliveredGift: 'Paid — here is your code',
      deliveredKey: 'Paid — here is your key',
      checkRb: 'Check your Roblox account',
      checkGame: 'Check your game account',
      keepLink: 'Keep this link to view your codes again',
      yourCodes: 'Your codes',
      copy: 'Copy',
      copied: 'Copied',
      how: 'How to use',
      st1: 'Go to roblox.com/redeem and log in',
      st2: 'Paste the code and tap Redeem',
      st3: 'The Robux land in your account',
      keep: "Don't share this code. Keep this order link to view it again.",
      details: 'Details',
      failed: 'Order failed',
      failedSub: 'Your payment was received but delivery failed. Contact support with your order number.',
      cancelled: 'Order cancelled',
      cancelledSub: 'No payment was taken. You can start a new order.',
      orderNotFound: 'Order not found',
      orderNotFoundSub: 'Please check the link and try again.',
      again: 'Buy again',
      payAgain: 'Create a new QR',
      contactSupport: 'Contact support',
      reordering: 'Creating a new order…',
      feedbackTitle: 'Happy with the service?',
      feedbackSub: 'Your feedback helps us improve',
      fbChips: ['⚡ Super fast', '😊 Easy to use', '💯 Great price', '🤝 Trusted'],
      fbPh: 'Add a comment… (optional)',
      fbSend: 'Send feedback',
      fbSending: 'Sending…',
      fbThanks: 'Thanks for your feedback! 🙏',
      fbErr: 'Please write at least 2 characters',
      pollErr: 'Connection issue — retrying…',
      statusPending: 'Awaiting payment',
      statusProcessing: 'Processing',
      statusDelivered: 'Delivered',
      statusFailed: 'Failed',
      statusCancelled: 'Cancelled',
      statusExpired: 'Expired',

      checkSub: 'Search by Roblox username + Robux amount, or see orders saved on this phone',
      trackByUser: 'Search by username',
      user: 'Username',
      trackUserPh: 'e.g. CoolKid123',
      robuxAmount: 'Robux amount',
      robuxAmountPh: 'e.g. 100',
      searchBtn: 'Search',
      searching: 'Searching…',
      searchEmpty: 'No matching orders',
      searchResult: 'Results',
      myOrders: 'Orders on this phone',
      noOrders: 'No orders on this phone yet. Try buying something first.',
      saved: 'Your orders are kept on this phone',

      chatTitle: 'Support chat',
      chatOnline: '● Online 24/7',
      chatPh: 'Type a message…',
      chatRate: 'Rate',
      chatRateTitle: 'Rate our support',
      chatThanks: 'Thank you! 🌟',
      chatErr: "Couldn't send — try again",
      chatAdmin: 'Support',
      chatBot: 'Auto',

      err_bad_user: 'Invalid username (3–20 letters, digits, _)',
      err_bad_amount: 'Invalid amount (10 – 5,000 R$)',
      err_out_of_stock: 'Out of stock — please try again later',
      err_unavailable: 'This package is unavailable',
      err_dup: 'That username is already in your order',
      err_not_found: 'Not found',
      err_bad_game: 'Unknown game',
      err_bad_pack: 'Invalid pack',
      err_bad_id: 'Invalid user ID',
      err_bad_zone: 'Invalid zone ID',
      err_bad_product: 'Invalid product',
      err_not_cancellable: 'This order can no longer be cancelled',
      err_order_expired: 'QR expired — not paid',
      err_not_payable: 'This order can no longer be paid',
      err_rate_limited: 'Too many requests — try again in a minute',
      err_network: 'No connection — check your internet',
      err_payment_unavailable: 'Payment is temporarily unavailable — try again',
      err_feedback_already: 'Feedback already sent',
      err_bad_feedback: 'Please write at least 2 characters',
      err_default: 'Something went wrong — please try again',
    },
  };

  // ══════════════════════════════════════════════════════════
  //  Helpers
  // ══════════════════════════════════════════════════════════
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = $('#app');

  const LS = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
    },
    del(key) {
      try { localStorage.removeItem(key); } catch { /* ignore */ }
    },
  };

  const state = {
    lang: LS.get('mekong.lang', 'km') === 'en' ? 'en' : 'km',
    theme: LS.get('mekong.theme', 'dark') === 'light' ? 'light' : 'dark',
    config: null,
    games: [],
    keys: null,
  };

  function t(key, vars) {
    let s = I18N[state.lang] && I18N[state.lang][key];
    if (s === undefined) s = I18N.en[key];
    if (s === undefined) s = key;
    if (vars && typeof s === 'string') {
      s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''));
    }
    return s;
  }

  function errMsg(code, ctx) {
    if (code === 'not_found') return t(ctx === 'player' ? 'notFoundPlayer' : 'notFound');
    if (code === 'no_thread') return t('chatErr');
    const k = 'err_' + code;
    const has = (I18N[state.lang] && I18N[state.lang][k] !== undefined) || I18N.en[k] !== undefined;
    return has ? t(k) : t('err_default');
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtUsd(cents) {
    return '$' + (Math.round(Number(cents) || 0) / 100).toFixed(2);
  }

  function fmtUsdN(dollars) {
    return '$' + (Math.round((Number(dollars) || 0) * 100) / 100).toFixed(2);
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleString(state.lang === 'km' ? 'km-KH' : 'en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch { return d.toISOString().slice(0, 16).replace('T', ' '); }
  }

  function mmss(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function hms(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
  }

  const statusKey = {
    pending_payment: 'statusPending', processing: 'statusProcessing', delivered: 'statusDelivered',
    failed: 'statusFailed', cancelled: 'statusCancelled', expired: 'statusExpired',
  };
  function statusLabel(st) { return t(statusKey[st] || 'statusPending'); }
  function statusBadge(st) {
    return `<span class="st ${esc(st)}">${esc(statusLabel(st))}</span>`;
  }

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fall through to legacy path */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }

  // ══════════════════════════════════════════════════════════
  //  API + caches
  // ══════════════════════════════════════════════════════════
  async function api(path, opts = {}) {
    let res;
    try {
      res = await fetch(path, {
        method: opts.method || 'GET',
        headers: {
          ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(opts.headers || {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        cache: 'no-store',
      });
    } catch {
      throw Object.assign(new Error('network'), { code: 'network', status: 0 });
    }
    let json;
    try { json = await res.json(); } catch { json = { ok: false, error: 'bad_response' }; }
    if (!json || json.ok !== true) {
      const err = new Error((json && json.error) || 'error');
      err.code = (json && json.error) || 'error';
      err.status = res.status;
      err.data = json || {};
      throw err;
    }
    return json;
  }

  async function getConfig() {
    state.config = await api('/api/config');
    return state.config;
  }
  async function getGames() {
    const res = await api('/api/games/config');
    state.games = res.games || [];
    return state.games;
  }
  async function getKeys() {
    state.keys = await api('/api/keys/config');
    return state.keys;
  }

  // ── Local order history ────────────────────────────────────
  function orderTitle(order) {
    if (!order || !Array.isArray(order.items) || !order.items.length) return order ? order.kind : 'Order';
    if (order.kind === 'robux') {
      const first = order.items[0];
      return `${first.robux} R$ → @${first.username}` + (order.items.length > 1 ? ` +${order.items.length - 1}` : '');
    }
    const first = order.items[0];
    return first.name + (order.items.length > 1 ? ` × ${order.items.length}` : '');
  }

  function saveOrderLocal(order) {
    if (!order || !order.token) return;
    const list = LS.get('mekong.orders', []);
    const rec = {
      token: order.token, kind: order.kind, title: orderTitle(order),
      price_cents: order.amount_cents, created_at: order.created_at, status: order.status,
    };
    const i = list.findIndex((x) => x && x.token === order.token);
    if (i >= 0) list[i] = rec; else list.unshift(rec);
    LS.set('mekong.orders', list.slice(0, 30));
  }

  // ══════════════════════════════════════════════════════════
  //  Router + timers
  // ══════════════════════════════════════════════════════════
  let renderSeq = 0;
  const timers = { poll: null, cd: null, home: null };
  function clearViewTimers() {
    if (timers.poll) clearTimeout(timers.poll);
    if (timers.cd) clearInterval(timers.cd);
    if (timers.home) clearInterval(timers.home);
    timers.poll = timers.cd = timers.home = null;
  }

  function navigate(path) {
    if (path === location.pathname + location.search) { render(); return; }
    history.pushState({}, '', path);
    render();
  }

  function setActiveTab(path) {
    const map = { '/': 'home', '/robux': 'robux', '/gift': 'gift', '/check': 'check' };
    const active = map[path] || '';
    $$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === active));
  }

  function applyStatic() {
    document.documentElement.lang = state.lang === 'km' ? 'km' : 'en';
    document.documentElement.setAttribute('data-theme', state.theme);
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.getAttribute('data-i18n')); });
    const langBtn = $('#langBtn'); if (langBtn) langBtn.textContent = state.lang === 'km' ? 'EN' : 'ខ្មែរ';
    const themeBtn = $('#themeBtn'); if (themeBtn) themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    const chatTitle = $('#chatTitle'); if (chatTitle) chatTitle.textContent = t('chatTitle');
    const chatSub = $('#chatSub'); if (chatSub) chatSub.textContent = t('chatOnline');
    const chatInput = $('#chatInput'); if (chatInput) chatInput.placeholder = t('chatPh');
  }

  const SPINNER = '<div class="loading"><span class="spinner"></span></div>';

  async function render() {
    clearViewTimers();
    const seq = ++renderSeq;
    const alive = () => seq === renderSeq;
    const rawPath = location.pathname.replace(/\/+$/, '') || '/';
    setActiveTab(rawPath);
    applyStatic();
    app.innerHTML = SPINNER;
    try {
      if (rawPath === '/') await viewHome(app, alive);
      else if (rawPath === '/robux') await viewRobux(app, alive);
      else if (rawPath === '/gift') await viewKeys(app, alive, 'gift');
      else if (rawPath === '/keys') await viewKeys(app, alive, 'key');
      else if (rawPath === '/mlbb' || rawPath === '/ros' || rawPath === '/freefire') await viewGame(app, alive, rawPath.slice(1));
      else if (rawPath === '/check') await viewCheck(app, alive);
      else if (/^\/order\/[A-Za-z0-9_-]{6,64}$/.test(rawPath)) await viewOrder(app, alive, rawPath.split('/')[2]);
      else app.innerHTML = notFoundView();
    } catch (e) {
      if (!alive()) return;
      app.innerHTML = `<div class="card stateCard"><div class="stateIcon bad">!</div><h2>${esc(t('err_default'))}</h2><p>${esc(e && e.code ? errMsg(e.code) : '')}</p><div class="btnRow"><a class="btn wide" href="/" data-nav>${esc(t('home'))}</a></div></div>`;
    }
    if (alive()) window.scrollTo(0, 0);
  }

  function notFoundView() {
    return `<div class="card stateCard"><div class="stateIcon bad">?</div><h2>404</h2><p>${esc(t('pageNotFound'))}</p><div class="btnRow"><a class="btn wide" href="/" data-nav>${esc(t('home'))}</a></div></div>`;
  }

  function vhead(title, sub, backHref = '/') {
    return `<div class="vhead"><a class="backBtn" href="${esc(backHref)}" data-nav aria-label="${esc(t('home'))}">←</a><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div></div>`;
  }

  function demoNoteHtml() {
    return state.config && state.config.demo ? `<div class="note">🧪 ${esc(t('demoNote'))}</div>` : '';
  }

  // ══════════════════════════════════════════════════════════
  //  HOME
  // ══════════════════════════════════════════════════════════
  async function viewHome(root, alive) {
    const [cfg, games, keys, rev] = await Promise.all([
      getConfig(),
      getGames().catch(() => []),
      getKeys().catch(() => ({ gifts: [], products: [] })),
      api('/api/reviews').catch(() => ({ items: [] })),
    ]);
    if (!alive()) return;

    const minOf = (arr, pick) => {
      const vals = arr.map(pick).filter((v) => typeof v === 'number');
      return vals.length ? Math.min(...vals) : null;
    };
    const minRobux = minOf(cfg.prices.filter((p) => p.available), (p) => p.price_cents);
    const minGift = minOf((keys.gifts || []).filter((g) => g.available), (g) => g.price_cents);
    const minKey = minOf((keys.products || []).filter((k) => k.available), (k) => k.price_cents);
    const gameMin = (code) => {
      const g = (games || []).find((x) => x.code === code);
      return g ? minOf(g.packs.filter((p) => p.available), (p) => p.price_cents) : null;
    };

    const tile = (o) => `<a class="tile ${o.cls || ''}${o.wide ? ' wide' : ''}" href="${o.href}" data-nav>
      <span class="ticon"${o.iconStyle ? ` style="${o.iconStyle}"` : ''}>${o.icon}</span>
      <span class="tbody"><span class="tname">${esc(o.name)}</span><span class="tsub">${esc(o.sub)}</span></span>
      <span class="trow"><span class="tprice">${o.price != null ? `<small>${esc(t('from'))}</small> ${fmtUsd(o.price)}` : ''}</span><span class="tgo">→</span></span>
    </a>`;

    const sale = cfg.sale;
    let stockPill;
    if (!cfg.in_stock && !cfg.preorder) {
      stockPill = `<span class="pill" style="background:rgba(240,82,82,.25);color:#ffd6d6">⛔ ${esc(t('stockOut'))}</span>`;
    } else if (cfg.preorder && !cfg.in_stock) {
      stockPill = `<span class="pill">⏳ ${esc(t('stockPre'))}</span>`;
    } else {
      const extra = cfg.stock != null ? ' · ' + t('stockLeft', { n: Number(cfg.stock).toLocaleString() }) : '';
      stockPill = `<span class="pill" style="background:rgba(34,197,94,.22);color:#c9f7d8">● ${esc(t('stockIn'))}${esc(extra)}</span>`;
    }

    const tgUser = String(cfg.support || '').replace(/^@/, '');
    const tg = tgUser ? 'https://t.me/' + encodeURIComponent(tgUser) : '';

    const tiles = [
      tile({ href: '/robux', cls: 'r-tile', wide: true, icon: 'R$', iconStyle: 'font-family:var(--ff-num);font-weight:800;font-size:18px;--a:#16a34a;--b:#4ade80', name: 'Robux', sub: t('rSub'), price: minRobux }),
      tile({ href: '/gift', cls: 'g-tile', icon: '🎁', name: t('giftCard'), sub: t('gSub'), price: minGift }),
      tile({ href: '/keys', cls: 'k-tile', icon: '🔑', name: t('keysTitle'), sub: t('kSub'), price: minKey }),
      tile({ href: '/mlbb', cls: 'ml-tile', icon: '💎', name: 'Mobile Legends', sub: t('mlSub'), price: gameMin('mlbb') }),
      tile({ href: '/ros', cls: 'ros-tile', icon: '🎯', name: 'Rules of Survival', sub: t('rosSub'), price: gameMin('ros') }),
      tile({ href: '/freefire', cls: 'ff-tile', icon: '🔥', name: 'Free Fire', sub: t('ffSub'), price: gameMin('freefire') }),
      tile({ href: '/check', cls: 'tr-tile', wide: true, icon: '🔎', name: t('trackTitle'), sub: t('trackSub'), price: null }),
    ].join('');

    const faq = [1, 2, 3, 4].map((i) => `<details><summary>${esc(t('q' + i))}</summary><p>${esc(t('a' + i))}</p></details>`).join('');

    const reviews = (rev.items || []).length
      ? rev.items.map((r) => `<div class="review">
          <div class="rh"><span class="av">${esc(String(r.name || '?').slice(0, 1).toUpperCase())}</span><b>${esc(r.name)}</b>
          <span class="stars">${'★'.repeat(Math.max(1, Math.min(5, r.rating || 5)))}</span></div>
          <p>${esc(r.text)}</p></div>`).join('')
      : `<div class="emptyBox">—</div>`;

    root.innerHTML = `
      <section class="card hero">
        <span class="pill">${cfg.demo ? '🧪 ' + esc(t('demoBadge')) : '⚡ ' + esc(t('liveBadge'))}</span>
        <h1>${esc(t('tagline'))}</h1>
        <p>${esc(t('heroSub'))}</p>
        ${sale ? `<div class="salebar" style="margin-top:14px;margin-bottom:0"><span>🔥 ${esc(t('saleOff', { pct: sale.pct }))}</span><span class="num" id="saleCd"></span></div>` : ''}
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">${stockPill}<span class="pill">💳 ${esc(t('payNote'))}</span></div>
      </section>

      <div class="sec">${esc(t('services'))}</div>
      <div class="grid">${tiles}</div>

      <div class="sec">${esc(t('howTitle'))}</div>
      <div class="card">
        <div class="howRow"><span class="n">1</span><span>${esc(t('how1'))}</span></div>
        <div class="howRow"><span class="n">2</span><span>${esc(t('how2'))}</span></div>
        <div class="howRow"><span class="n">3</span><span>${esc(t('how3'))}</span></div>
      </div>

      <div class="sec">${esc(t('faq'))}</div>
      <div class="card faq">${faq}</div>

      <div class="sec">${esc(t('reviews'))}</div>
      <div class="card reviews" style="padding:14px">${reviews}</div>

      <div class="sec">${esc(t('help247'))}</div>
      <div class="card helpCard">
        <span class="ticon">✈️</span>
        <div class="grow"><b>${esc(t('help247'))}</b><div class="muted small">${esc(t('helpSub'))}</div></div>
        ${tg ? `<a class="btn sm" href="${esc(tg)}" target="_blank" rel="noopener">${esc(t('tgSupport'))}</a>` : ''}
      </div>

      <div class="center muted small" style="margin-top:22px">${esc(t('rights'))}</div>`;

    // live sale countdown
    if (sale) {
      const end = new Date(sale.ends_at).getTime();
      const paint = () => {
        const el = root.querySelector('#saleCd');
        if (!el) return;
        const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
        el.textContent = t('saleEnds', { t: hms(left) });
      };
      paint();
      timers.home = setInterval(paint, 1000);
    }
  }

  // ══════════════════════════════════════════════════════════
  //  ROBUX
  // ══════════════════════════════════════════════════════════
  async function viewRobux(root, alive) {
    const cfg = await getConfig();
    if (!alive()) return;

    let lookup = null;   // { username, display, avatar, id, mock }
    let sel = null;      // { robux, price_cents, custom }
    const cart = [];     // { username, robux, price_cents }

    root.innerHTML = `
      ${vhead(t('vRobuxTitle'), t('rSub'))}
      ${demoNoteHtml()}
      ${!cfg.in_stock && !cfg.preorder ? `<div class="warn" style="margin-bottom:12px">⛔ ${esc(t('stockOut'))}</div>` : ''}

      <section class="card step">
        <h3><span class="n">1</span>${esc(t('s1'))}</h3>
        <label class="lbl" for="rbUser">${esc(t('uLabel'))}</label>
        <div class="row">
          <input id="rbUser" type="text" placeholder="${esc(t('uPh'))}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20">
          <button id="rbCheck" class="btn" type="button">${esc(t('check'))}</button>
        </div>
        <div class="err" id="rbLookupErr" hidden></div>
        <div id="rbLookup"></div>
        <details class="hint"><summary>${esc(t('whereUser'))}</summary><p>${esc(t('whereUserA'))}</p></details>
      </section>

      <section class="card step">
        <h3><span class="n">2</span>${esc(t('s2'))}</h3>
        <div id="rbNeed" class="muted small" style="margin-bottom:10px"></div>
        <div class="picks" id="rbPicks"></div>
        <div style="margin-top:13px">
          <label class="lbl" for="rbCustom">${esc(t('custom', { min: cfg.custom_min.toLocaleString(), max: cfg.custom_max.toLocaleString() }))}</label>
          <div class="row">
            <input id="rbCustom" type="number" inputmode="numeric" min="${cfg.custom_min}" max="${cfg.custom_max}" step="1" placeholder="${esc(t('customPh'))}">
            <span id="rbCustomPrice" class="cpv muted small"></span>
          </div>
        </div>
        <div class="btnRow"><button class="btn wide" id="rbAdd" type="button" disabled>${esc(t('addToOrder'))}</button></div>
        <div class="small muted" style="margin-top:9px">ℹ️ ${esc(t('limit'))}</div>
      </section>

      <section class="card step">
        <h3><span class="n">3</span>${esc(t('cart'))}</h3>
        <div id="rbCartList"></div>
        <div class="totalRow"><span>${esc(t('total'))}</span><span class="tv" id="rbTotal">${fmtUsd(0)}</span></div>
        <div class="payMethod"><span class="pmLogo">ABA</span><div><b>ABA PayWay · KHQR</b><small>${esc(t('scanInstant'))}</small></div><span class="pmOk">✓</span></div>
        <div class="err" id="rbBuyErr" hidden></div>
        <div class="btnRow"><button class="btn green wide" id="rbBuy" type="button" disabled>${esc(t('buyNow'))}</button></div>
      </section>`;

    const el = {
      user: $('#rbUser', root), check: $('#rbCheck', root), lookup: $('#rbLookup', root),
      lookupErr: $('#rbLookupErr', root), picks: $('#rbPicks', root), need: $('#rbNeed', root),
      custom: $('#rbCustom', root), customPrice: $('#rbCustomPrice', root), add: $('#rbAdd', root),
      cartList: $('#rbCartList', root), total: $('#rbTotal', root), buy: $('#rbBuy', root),
      buyErr: $('#rbBuyErr', root),
    };

    function showLookupErr(msg) {
      el.lookupErr.textContent = msg || '';
      el.lookupErr.hidden = !msg;
    }

    function resetLookup() {
      lookup = null; sel = null;
      showLookupErr('');
      renderLookup(); renderPicks(); updateAdd();
    }

    function renderLookup() {
      el.lookup.innerHTML = '';
      if (!lookup) return;
      const initial = String(lookup.display || lookup.username || '?').slice(0, 1).toUpperCase();
      el.lookup.innerHTML = `<div class="who">
        <span class="avatar">${lookup.avatar ? `<img src="${esc(lookup.avatar)}" alt="">` : esc(initial)}</span>
        <div class="wmain">
          <div class="wname">${esc(lookup.display || lookup.username)}</div>
          <div class="wsub">@${esc(lookup.username)} · ID ${esc(String(lookup.id))}${lookup.mock ? ' · ' + esc(t('demoTag')) : ''}</div>
        </div>
        <span class="wok" title="${esc(t('found'))}">✓</span>
      </div>`;
    }

    function quote(n) {
      if (!Number.isInteger(n) || n < cfg.custom_min || n > cfg.custom_max) return null;
      const pack = cfg.prices.find((p) => p.robux === n);
      if (pack) return pack.available ? { robux: n, price_cents: pack.price_cents, custom: false } : null;
      const cents = Math.round((n * cfg.per100_cents) / 100);
      const was = cfg.per100_was != null ? Math.round(n * cfg.per100_was) : null;
      return { robux: n, price_cents: cents, was_cents: was && was > cents ? was : null, custom: true };
    }

    function renderPicks() {
      el.need.textContent = lookup ? '' : t('needUser');
      el.need.hidden = !!lookup;
      el.picks.innerHTML = cfg.prices.map((p) => {
        const disabled = !p.available || !lookup;
        const pressed = sel && sel.robux === p.robux && !sel.custom;
        const priceHtml = p.was
          ? `<s>${fmtUsdN(p.was)}</s>${fmtUsd(p.price_cents)}`
          : fmtUsd(p.price_cents);
        return `<button type="button" class="pick" data-robux="${p.robux}" aria-pressed="${pressed ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}>
          <span class="pk-a">${Number(p.robux).toLocaleString()} R$</span><span class="pk-p">${priceHtml}</span></button>`;
      }).join('');
    }

    function updateAdd() {
      el.add.disabled = !(lookup && sel);
      el.add.textContent = sel ? `${t('addToOrder')} · ${fmtUsd(sel.price_cents)}` : t('addToOrder');
    }

    function renderCart() {
      if (!cart.length) {
        el.cartList.innerHTML = `<div class="emptyBox">${esc(t('cartEmpty'))}</div>`;
      } else {
        el.cartList.innerHTML = cart.map((it, i) => `<div class="srow">
          <div class="smain"><div class="stitle">@${esc(it.username)}</div><div class="ssub">${Number(it.robux).toLocaleString()} R$</div></div>
          <div class="sprice">${fmtUsd(it.price_cents)}</div>
          <button class="xbtn" type="button" data-rm="${i}" aria-label="${esc(t('remove'))}">✕</button>
        </div>`).join('');
      }
      const total = cart.reduce((a, b) => a + b.price_cents, 0);
      el.total.textContent = fmtUsd(total);
      el.buy.disabled = !cart.length;
      el.buy.textContent = cart.length ? `${t('buyNow')} · ${fmtUsd(total)}` : t('buyNow');
    }

    async function doLookup() {
      const raw = el.user.value.trim().replace(/^@/, '');
      el.user.value = raw;
      lookup = null; sel = null;
      el.custom.value = ''; el.customPrice.textContent = '';
      showLookupErr('');
      renderLookup(); renderPicks(); updateAdd();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(raw)) { showLookupErr(t('badUser')); return; }
      el.check.disabled = true; el.check.textContent = t('checking');
      try {
        const res = await api('/api/lookup', { method: 'POST', body: { username: raw } });
        if (!alive()) return;
        lookup = {
          username: res.name || raw, display: res.display || res.name || raw,
          avatar: res.avatar || null, id: res.id || 0, mock: !!res.mock,
        };
        renderLookup(); renderPicks(); updateAdd();
      } catch (e) {
        if (!alive()) return;
        showLookupErr(errMsg(e.code, 'roblox'));
      } finally {
        if (alive()) { el.check.disabled = false; el.check.textContent = t('check'); }
      }
    }

    el.user.addEventListener('input', () => { if (lookup || !el.lookupErr.hidden) { lookup = null; sel = null; renderLookup(); renderPicks(); updateAdd(); showLookupErr(''); } });
    el.user.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLookup(); } });
    el.check.addEventListener('click', doLookup);

    el.picks.addEventListener('click', (e) => {
      const b = e.target.closest('.pick');
      if (!b || b.disabled || !lookup) return;
      const p = cfg.prices.find((x) => x.robux === Number(b.dataset.robux));
      if (!p) return;
      sel = { robux: p.robux, price_cents: p.price_cents, custom: false };
      el.custom.value = ''; el.customPrice.textContent = '';
      renderPicks(); updateAdd();
    });

    el.custom.addEventListener('input', () => {
      const raw = el.custom.value.trim();
      if (!raw) {
        if (sel && sel.custom) sel = null;
        el.customPrice.textContent = '';
        renderPicks(); updateAdd();
        return;
      }
      const n = parseInt(raw, 10);
      const q = quote(n);
      if (q) {
        sel = q;
        el.customPrice.textContent = q.was_cents
          ? `${t('priceEq', { p: fmtUsd(q.price_cents) })}`
          : t('priceEq', { p: fmtUsd(q.price_cents) });
      } else {
        if (sel && sel.custom) sel = null;
        el.customPrice.textContent = '';
      }
      renderPicks(); updateAdd();
    });

    el.add.addEventListener('click', () => {
      if (!lookup || !sel) return;
      const existing = cart.find((x) => x.username.toLowerCase() === lookup.username.toLowerCase());
      if (existing) {
        existing.robux = sel.robux; existing.price_cents = sel.price_cents;
        toast(t('updated'));
      } else if (cart.length >= 5) {
        toast(t('maxItems'));
        return;
      } else {
        cart.push({ username: lookup.username, robux: sel.robux, price_cents: sel.price_cents });
        toast(t('added'));
      }
      sel = null;
      el.custom.value = ''; el.customPrice.textContent = '';
      renderPicks(); updateAdd(); renderCart();
    });

    el.cartList.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rm]');
      if (!b) return;
      cart.splice(Number(b.dataset.rm), 1);
      renderCart();
    });

    el.buy.addEventListener('click', async () => {
      if (!cart.length) return;
      el.buy.disabled = true;
      el.buyErr.hidden = true;
      el.buy.textContent = t('creating');
      try {
        const res = await api('/api/order', {
          method: 'POST',
          body: { items: cart.map((x) => ({ username: x.username, robux: x.robux })), payment_method: 'aba' },
        });
        saveOrderLocal(res.order);
        navigate('/order/' + res.token);
      } catch (e) {
        if (!alive()) return;
        el.buyErr.textContent = errMsg(e.code);
        el.buyErr.hidden = false;
        renderCart();
      }
    });

    renderLookup(); renderPicks(); renderCart();
  }

  // ══════════════════════════════════════════════════════════
  //  GAME TOP-UP (MLBB / ROS / Free Fire)
  // ══════════════════════════════════════════════════════════
  async function viewGame(root, alive, code) {
    const games = await getGames().catch(() => []);
    if (!alive()) return;
    const g = games.find((x) => x.code === code);
    if (!g) { root.innerHTML = notFoundView(); return; }
    const cfg = await getConfig().catch(() => state.config || {});

    let lookup = null; // { user_id, zone, nickname }
    let sel = null;    // pack
    let qty = 1;

    root.innerHTML = `
      <div class="vhead">
        <a class="backBtn" href="/" data-nav aria-label="${esc(t('home'))}">←</a>
        <span style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-size:24px;flex:0 0 auto;background:linear-gradient(135deg, ${esc(g.color || '#2563eb')}, #2f7bff)">${esc(g.emoji || '🎮')}</span>
        <div><h1>${esc(g.name)}</h1><p>${esc(t('gameSub'))}</p></div>
      </div>
      ${demoNoteHtml()}

      <section class="card step">
        <h3><span class="n">1</span>${esc(t('s1Game'))}</h3>
        <label class="lbl" for="gUid">${esc(t('uidLabel'))}</label>
        <div class="row">
          <input id="gUid" type="text" inputmode="numeric" placeholder="${esc(t('uidPh'))}" autocomplete="off" maxlength="32">
          ${g.needs_zone ? `<input id="gZone" type="text" inputmode="numeric" placeholder="${esc(t('zonePh'))}" autocomplete="off" maxlength="12" style="max-width:118px">` : ''}
          <button id="gCheck" class="btn" type="button">${esc(t('lookupId'))}</button>
        </div>
        <div class="err" id="gErr" hidden></div>
        <div id="gWho"></div>
        <details class="hint"><summary>${esc(t('whereId'))}</summary><p>${esc(t('whereIdA'))}</p></details>
      </section>

      <section class="card step">
        <h3><span class="n">2</span>${esc(t('choosePack'))}</h3>
        <div id="gNeed" class="muted small" style="margin-bottom:10px"></div>
        <div class="packGrid" id="gPacks"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px">
          <span class="muted small">${esc(t('qty'))}</span>
          <div class="stepper">
            <button type="button" id="gMinus" aria-label="-">−</button><span id="gQty">1</span><button type="button" id="gPlus" aria-label="+">+</button>
          </div>
        </div>
        <div class="totalRow"><span>${esc(t('total'))}</span><span class="tv" id="gTotal">${fmtUsd(0)}</span></div>
        <div class="err" id="gBuyErr" hidden></div>
        <div class="btnRow"><button class="btn green wide" id="gBuy" type="button" disabled>${esc(t('buyNow'))}</button></div>
      </section>`;

    const el = {
      uid: $('#gUid', root), zone: $('#gZone', root), check: $('#gCheck', root),
      err: $('#gErr', root), who: $('#gWho', root), need: $('#gNeed', root),
      packs: $('#gPacks', root), minus: $('#gMinus', root), plus: $('#gPlus', root),
      qty: $('#gQty', root), total: $('#gTotal', root), buyErr: $('#gBuyErr', root), buy: $('#gBuy', root),
    };

    function showErr(msg) { el.err.textContent = msg || ''; el.err.hidden = !msg; }

    function maxQty() {
      if (!sel) return 10;
      return Math.max(1, Math.min(10, sel.stock == null ? 10 : sel.stock));
    }

    function renderWho() {
      el.who.innerHTML = '';
      if (!lookup) return;
      const name = lookup.nickname || lookup.local_name || lookup.user_id;
      el.who.innerHTML = `<div class="who">
        <span class="avatar">${esc(String(name).slice(0, 1).toUpperCase())}</span>
        <div class="wmain">
          <div class="wname">${esc(name)}${lookup.local_name && lookup.nickname ? ` <span class="muted small">(${esc(lookup.local_name)})</span>` : ''}</div>
          <div class="wsub">ID: ${esc(lookup.user_id)}${lookup.zone ? ` · Zone: ${esc(lookup.zone)}` : ''}</div>
        </div>
        <span class="wok" title="${esc(t('found'))}">✓</span>
      </div>`;
    }

    function renderPacks() {
      el.need.textContent = lookup ? '' : t('needCheckId');
      el.need.hidden = !!lookup;
      const packs = g.packs || [];
      if (!packs.length) { el.packs.innerHTML = `<div class="emptyBox" style="grid-column:1/-1">${esc(t('noPacks'))}</div>`; return; }
      el.packs.innerHTML = packs.map((p) => {
        const disabled = !p.available || !lookup;
        const pressed = sel && sel.id === p.id;
        return `<button type="button" class="pack" data-pack="${p.id}" aria-pressed="${pressed ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}>
          <span class="pa">${esc(p.name)}</span><span class="pp">${p.available ? fmtUsd(p.price_cents) : esc(t('unavailable'))}</span></button>`;
      }).join('');
    }

    function updateTotal() {
      const mx = maxQty();
      if (qty > mx) qty = mx;
      if (qty < 1) qty = 1;
      el.qty.textContent = String(qty);
      el.minus.disabled = qty <= 1;
      el.plus.disabled = qty >= mx || !sel;
      const total = sel ? sel.price_cents * qty : 0;
      el.total.textContent = fmtUsd(total);
      el.buy.disabled = !(lookup && sel);
      el.buy.textContent = sel ? `${t('buyNow')} · ${fmtUsd(total)}` : t('buyNow');
    }

    function resetOnInput() {
      lookup = null; sel = null; qty = 1;
      showErr('');
      renderWho(); renderPacks(); updateTotal();
    }

    async function doLookup() {
      const uid = el.uid.value.trim();
      const zone = el.zone ? el.zone.value.trim() : '';
      lookup = null; sel = null; qty = 1;
      showErr('');
      renderWho(); renderPacks(); updateTotal();
      if (!/^[A-Za-z0-9_.-]{2,32}$/.test(uid)) { showErr(t('badId')); return; }
      if (g.needs_zone && !zone) { showErr(t('badZone')); return; }
      if (zone && !/^[A-Za-z0-9_.-]{1,12}$/.test(zone)) { showErr(t('badZone')); return; }
      el.check.disabled = true; el.check.textContent = t('checkingId');
      try {
        const res = await api('/api/games/lookup', {
          method: 'POST', body: { game: g.code, user_id: uid, zone },
        });
        if (!alive()) return;
        lookup = { user_id: res.user_id || uid, zone: res.zone || (g.needs_zone ? zone : null), nickname: res.nickname || null, local_name: res.local_name || null };
        renderWho(); renderPacks(); updateTotal();
      } catch (e) {
        if (!alive()) return;
        showErr(e.code === 'not_found' ? t('notFoundPlayer') : errMsg(e.code, 'player'));
      } finally {
        if (alive()) { el.check.disabled = false; el.check.textContent = t('lookupId'); }
      }
    }

    el.uid.addEventListener('input', resetOnInput);
    if (el.zone) el.zone.addEventListener('input', resetOnInput);
    el.check.addEventListener('click', doLookup);
    el.uid.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLookup(); } });
    if (el.zone) el.zone.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doLookup(); } });

    el.packs.addEventListener('click', (e) => {
      const b = e.target.closest('.pack');
      if (!b || b.disabled || !lookup) return;
      const p = (g.packs || []).find((x) => x.id === Number(b.dataset.pack));
      if (!p) return;
      sel = p;
      qty = 1;
      renderPacks(); updateTotal();
    });
    el.minus.addEventListener('click', () => { qty = Math.max(1, qty - 1); updateTotal(); });
    el.plus.addEventListener('click', () => { qty = Math.min(maxQty(), qty + 1); updateTotal(); });

    el.buy.addEventListener('click', async () => {
      if (!lookup || !sel) return;
      el.buy.disabled = true; el.buyErr.hidden = true;
      el.buy.textContent = t('creating');
      try {
        const res = await api('/api/games/order', {
          method: 'POST',
          body: { game: g.code, pack_id: sel.id, user_id: lookup.user_id, zone: lookup.zone || '', qty, payment_method: 'aba' },
        });
        saveOrderLocal(res.order);
        navigate('/order/' + res.token);
      } catch (e) {
        if (!alive()) return;
        el.buyErr.textContent = errMsg(e.code);
        el.buyErr.hidden = false;
        updateTotal();
      }
    });

    renderPacks(); updateTotal();
  }

  // ══════════════════════════════════════════════════════════
  //  KEYS / GIFT CARDS
  // ══════════════════════════════════════════════════════════
  async function viewKeys(root, alive, kind) {
    const [kc, cfg] = await Promise.all([
      getKeys().catch(() => ({ gifts: [], products: [] })),
      getConfig().catch(() => state.config || {}),
    ]);
    if (!alive()) return;
    const list = (kind === 'gift' ? kc.gifts : kc.products) || [];
    const isGift = kind === 'gift';
    let sel = null;
    let qty = 1;

    root.innerHTML = `
      ${vhead(isGift ? t('giftCard') : t('keysTitle'), isGift ? t('gSub') : t('kSub'))}
      ${demoNoteHtml()}

      <section class="card step">
        <h3><span class="n">1</span>${esc(isGift ? t('giftPick') : t('keyPick'))}</h3>
        <div class="kList" id="kList"></div>
      </section>

      <section class="card step">
        <h3><span class="n">2</span>${esc(t('s2Checkout'))}</h3>
        <div id="kSelected"></div>
        ${isGift ? `<div style="margin-top:13px">
          <label class="lbl" for="kUser">${esc(t('giftUserLabel'))}</label>
          <input id="kUser" type="text" placeholder="${esc(t('giftUserPh'))}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20">
          <div class="small muted" style="margin-top:5px">${esc(t('giftUserSub'))}</div>
        </div>` : ''}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px">
          <span class="muted small">${esc(t('qty'))}</span>
          <div class="stepper"><button type="button" id="kMinus" aria-label="-">−</button><span id="kQty">1</span><button type="button" id="kPlus" aria-label="+">+</button></div>
        </div>
        <div class="payMethod"><span class="pmLogo">ABA</span><div><b>ABA PayWay · KHQR</b><small>${esc(t('scanInstant'))}</small></div><span class="pmOk">✓</span></div>
        <div class="totalRow"><span>${esc(t('total'))}</span><span class="tv" id="kTotal">${fmtUsd(0)}</span></div>
        <div class="err" id="kErr" hidden></div>
        <div class="btnRow"><button class="btn green wide" id="kBuy" type="button" disabled>${esc(t('buyNow'))}</button></div>
      </section>`;

    const el = {
      list: $('#kList', root), selected: $('#kSelected', root), user: $('#kUser', root),
      minus: $('#kMinus', root), plus: $('#kPlus', root), qty: $('#kQty', root),
      total: $('#kTotal', root), err: $('#kErr', root), buy: $('#kBuy', root),
    };

    function maxQty() { return sel ? Math.max(1, Math.min(10, sel.stock)) : 1; }

    function renderList() {
      if (!list.length) { el.list.innerHTML = `<div class="emptyBox">${esc(t('none'))}</div>`; return; }
      el.list.innerHTML = list.map((p) => {
        const pressed = sel && sel.id === p.id;
        return `<button type="button" class="kCard" data-id="${p.id}" aria-pressed="${pressed ? 'true' : 'false'}" ${p.available ? '' : 'disabled'}>
          <span>
            <span class="kn">${esc(p.name)}${p.badge ? `<span class="kbadge">${esc(p.badge)}</span>` : ''}</span>
            <span class="kd" style="display:block">${esc(p.descr)}</span>
            <span class="kd" style="display:block;margin-top:3px">${p.available ? '● ' + esc(t('stockLeftN', { n: p.stock })) : '⛔ ' + esc(t('unavailable'))}</span>
          </span>
          <span class="kp">${p.available ? fmtUsd(p.price_cents) : esc(t('unavailable'))}</span>
        </button>`;
      }).join('');
    }

    function renderSelected() {
      if (!sel) { el.selected.innerHTML = `<div class="emptyBox">${esc(t('pickProduct'))}</div>`; return; }
      el.selected.innerHTML = `<div class="srow">
          <div class="smain">
            <div class="stitle">${esc(sel.name)}${sel.badge ? ` <span class="kbadge">${esc(sel.badge)}</span>` : ''}</div>
            <div class="ssub">${esc(sel.descr)}</div>
          </div>
          <div class="sprice">${fmtUsd(sel.price_cents)}</div>
        </div>
        ${Array.isArray(sel.features) && sel.features.length ? `<ul class="featList">${sel.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;
    }

    function updateTotal() {
      const mx = maxQty();
      if (qty > mx) qty = mx;
      if (qty < 1) qty = 1;
      el.qty.textContent = String(qty);
      el.minus.disabled = qty <= 1 || !sel;
      el.plus.disabled = !sel || qty >= mx;
      const total = sel ? sel.price_cents * qty : 0;
      el.total.textContent = fmtUsd(total);
      el.buy.disabled = !sel || !sel.available;
      el.buy.textContent = sel ? `${t('buyNow')} · ${fmtUsd(total)}` : t('buyNow');
    }

    el.list.addEventListener('click', (e) => {
      const b = e.target.closest('.kCard');
      if (!b || b.disabled) return;
      const p = list.find((x) => x.id === Number(b.dataset.id));
      if (!p) return;
      sel = p; qty = 1;
      el.err.hidden = true;
      renderList(); renderSelected(); updateTotal();
    });
    el.minus.addEventListener('click', () => { qty = Math.max(1, qty - 1); updateTotal(); });
    el.plus.addEventListener('click', () => { qty = Math.min(maxQty(), qty + 1); updateTotal(); });

    el.buy.addEventListener('click', async () => {
      if (!sel) return;
      el.err.hidden = true;
      let username;
      if (isGift && el.user) {
        const u = el.user.value.trim().replace(/^@/, '');
        if (u && !/^[A-Za-z0-9_]{3,20}$/.test(u)) {
          el.err.textContent = t('badUser'); el.err.hidden = false; return;
        }
        if (u) username = u;
      }
      el.buy.disabled = true;
      el.buy.textContent = t('creating');
      try {
        const body = { product_id: sel.id, qty, payment_method: 'aba' };
        if (username) body.username = username;
        const res = await api('/api/keys/order', { method: 'POST', body });
        saveOrderLocal(res.order);
        navigate('/order/' + res.token);
      } catch (e) {
        if (!alive()) return;
        el.err.textContent = errMsg(e.code); el.err.hidden = false;
        updateTotal();
      }
    });

    renderList(); renderSelected(); updateTotal();
  }

  // ══════════════════════════════════════════════════════════
  //  ORDER / PAYMENT VIEW
  // ══════════════════════════════════════════════════════════
  function orderItemRow(it, kind) {
    let title, sub;
    if (kind === 'robux') {
      title = '@' + (it.username || '?');
      sub = `${it.robux == null ? '' : Number(it.robux).toLocaleString() + ' R$'}`;
    } else if (it.game_code && it.game_code !== 'key' && it.game_code !== 'gift') {
      title = it.name + (it.qty > 1 ? ` × ${it.qty}` : '');
      sub = `ID: ${it.username || ''}${it.zone ? ` · Zone: ${it.zone}` : ''}`;
    } else {
      title = it.name;
      sub = it.username ? '@' + it.username : '';
      if (it.qty > 1) title += ` × ${it.qty}`;
    }
    return `<div class="srow">
      <div class="smain"><div class="stitle">${esc(title)}</div>${sub ? `<div class="ssub">${esc(sub)}</div>` : ''}</div>
      <div class="sprice">${fmtUsd(it.price_cents)}</div>
    </div>`;
  }

  function itemsHtml(o) {
    if (!Array.isArray(o.items) || !o.items.length) return '';
    return `<div class="sec">${esc(t('details'))}</div>
      <div class="card" style="padding:10px 16px">${o.items.map((it) => orderItemRow(it, o.kind)).join('')}</div>`;
  }

  async function viewOrder(root, alive, token) {
    let order = null;
    let expiresAt = 0;
    let loading = false;
    let expireRequested = false;
    let fbChip = null;

    root.innerHTML = SPINNER;
    timers.cd = setInterval(tick, 1000);

    await Promise.all([getConfig().catch(() => null), load(true)]);

    function schedule(ms, fn) {
      if (timers.poll) clearTimeout(timers.poll);
      timers.poll = setTimeout(() => { if (alive()) fn(); }, ms);
    }

    function scheduleNext() {
      if (timers.poll) { clearTimeout(timers.poll); timers.poll = null; }
      if (!order) return;
      if (order.status === 'pending_payment') {
        schedule(order.seconds_left <= 0 ? 1500 : 3500, () => load(false));
      } else if (order.status === 'processing') {
        schedule(2500, () => load(false));
      }
    }

    function renderNotFound() {
      root.innerHTML = `<div class="card stateCard">
        <div class="stateIcon bad">?</div>
        <h2>${esc(t('orderNotFound'))}</h2>
        <p>${esc(t('orderNotFoundSub'))}</p>
        <div class="btnRow"><a class="btn wide" href="/" data-nav>${esc(t('home'))}</a></div>
      </div>`;
    }

    function renderLoadError() {
      root.innerHTML = `<div class="card stateCard">
        <div class="stateIcon bad">!</div>
        <h2>${esc(t('err_network'))}</h2>
        <div class="btnRow">
          <button class="btn" id="retryLoad" type="button">${esc(t('retry'))}</button>
          <a class="btn soft" href="/" data-nav>${esc(t('home'))}</a>
        </div>
      </div>`;
      const b = root.querySelector('#retryLoad');
      if (b) b.addEventListener('click', () => load(true));
    }

    async function load(initial) {
      if (loading) return;
      loading = true;
      if (initial && !order) root.innerHTML = SPINNER;
      try {
        const res = await api('/api/order/status/' + encodeURIComponent(token));
        if (!alive()) return;
        setOrder(res.order);
      } catch (e) {
        if (!alive()) return;
        if (e.code === 'not_found' || e.status === 404) { order = null; renderNotFound(); return; }
        if (!order) { renderLoadError(); return; }
        const ne = root.querySelector('#netErr');
        if (ne) ne.hidden = false;
        schedule(5000, () => load(false));
      } finally {
        loading = false;
      }
    }

    function setOrder(o) {
      order = o;
      expiresAt = Date.now() + Math.max(0, o.seconds_left || 0) * 1000;
      expireRequested = false;
      fbChip = null;
      saveOrderLocal(o);
      renderOrder();
      scheduleNext();
    }

    function tick() {
      if (!alive() || !order) return;
      if (order.status !== 'pending_payment') return;
      const left = Math.max(0, Math.round((expiresAt - Date.now()) / 1000));
      const num = root.querySelector('#cdNum');
      const bar = root.querySelector('#cdBar');
      if (num) num.textContent = mmss(left);
      if (bar) {
        const total = Math.max(1, order.pay_seconds || 900);
        bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / total))})`;
      }
      if (left <= 0 && !expireRequested) {
        expireRequested = true;
        load(false);
      }
    }

    function sendingTitle(o) {
      if (o.kind === 'robux') return t('sending');
      if (o.kind === 'key') return t('sendingKey');
      return t('sendingGame');
    }

    function payHtml(o) {
      const qr = o.qr_url
        ? `<img src="${esc(o.qr_url)}" alt="KHQR" width="260">`
        : `<div class="muted">QR unavailable</div>`;
      return `<div class="card payCard">
        <div class="payHead"><span class="h">💳 ${esc(t('payT'))}</span><span class="who2">${esc(t('orderNo'))} ${esc(o.token)}</span></div>
        <div class="amtBig">${fmtUsd(o.amount_cents)}</div>
        <div class="qrbox">${qr}</div>
        <div class="scanTxt">${esc(t('scan'))}</div>
        ${o.deep ? `<div class="btnRow"><a class="btn soft wide" href="${esc(o.deep)}" target="_blank" rel="noopener">📱 ${esc(t('openBank'))}</a></div>` : ''}
        <div class="cdRow">⏳ ${esc(t('left'))} <span class="num" id="cdNum">--:--</span></div>
        <div class="cdbar"><i id="cdBar"></i></div>
        <div class="waitPay"><span class="spinner"></span>${esc(t('waitPay'))}</div>
        ${o.demo ? `<div class="demoBox"><div class="dt">${esc(t('demoTitle'))}</div><button class="btn" id="simPay" type="button">⚡ ${esc(t('fakePay'))}</button></div>` : ''}
        <div class="btnRow"><button class="btn ghost" id="cancelOrd" type="button">${esc(t('cancel'))}</button></div>
      </div>`;
    }

    function deliveredHtml(o) {
      const k = o.kind;
      let title, sub;
      if (k === 'robux') { title = t('deliveredRobux'); sub = t('checkRb'); }
      else if (k === 'key') { title = o.key_kind === 'gift' ? t('deliveredGift') : t('deliveredKey'); sub = t('keepLink'); }
      else { title = t('deliveredGame'); sub = t('checkGame'); }
      return `<div class="card stateCard">
        <div class="stateIcon ok">✓</div>
        <h2>${esc(title)}</h2>
        <p>${esc(sub)}</p>
        <p class="small muted" style="margin-top:8px">${esc(t('orderNo'))} <span style="font-family:ui-monospace,Menlo,monospace">${esc(o.token)}</span></p>
      </div>`;
    }

    function codesHtml(o) {
      if (!Array.isArray(o.codes) || !o.codes.length) return '';
      const gift = o.key_kind === 'gift';
      const rows = o.codes.map((c) => `<div class="codeRow">
        <code>${esc(c)}</code><button class="copyBtn" type="button" data-copy="${esc(c)}">${esc(t('copy'))}</button>
      </div>`).join('');
      const how = gift
        ? `<div class="sec" style="margin:14px 4px 6px">${esc(t('how'))}</div>
           <ol class="howList"><li>${esc(t('st1'))}</li><li>${esc(t('st2'))}</li><li>${esc(t('st3'))}</li></ol>
           <div class="warn">${esc(t('keep'))}</div>`
        : `<div class="warn">${esc(t('keep'))}</div>`;
      return `<div class="card" style="margin-top:14px">
        <div class="sec" style="margin:0 4px 6px">${esc(t('yourCodes'))}</div>
        ${rows}${how}
      </div>`;
    }

    function feedbackHtml(o) {
      if (o.feedback) {
        return `<div class="card fbBox" style="margin-top:14px">
          <b>${esc(t('feedbackTitle'))}</b>
          <div class="ok-note">🙏 ${esc(t('fbThanks'))}</div>
        </div>`;
      }
      const chips = t('fbChips');
      return `<div class="card fbBox" style="margin-top:14px">
        <b>${esc(t('feedbackTitle'))}</b>
        <span class="muted">${esc(t('feedbackSub'))}</span>
        <div class="fbchips" id="fbChips">
          ${(Array.isArray(chips) ? chips : []).map((c, i) => `<button type="button" data-fb="${i}" aria-pressed="false">${esc(c)}</button>`).join('')}
        </div>
        <textarea id="fbText" maxlength="500" placeholder="${esc(t('fbPh'))}"></textarea>
        <div class="err" id="fbErr" hidden></div>
        <div class="btnRow"><button class="btn wide" id="fbSend" type="button">${esc(t('fbSend'))}</button></div>
      </div>`;
    }

    function actionsHtml(o, delivered, status) {
      const support = (state.config && state.config.support) || '';
      const tg = support ? 'https://t.me/' + encodeURIComponent(String(support).replace(/^@/, '')) : '';
      const againLbl = delivered ? t('again') : t('payAgain');
      return `<div class="btnRow" style="margin-top:14px">
        ${o.reorder ? `<button class="btn green" id="reorderBtn" type="button">🔁 ${esc(againLbl)}</button>` : ''}
        ${status === 'failed' && tg ? `<a class="btn soft" href="${esc(tg)}" target="_blank" rel="noopener">✈️ ${esc(t('contactSupport'))}</a>` : ''}
        <a class="btn soft" href="/" data-nav>${esc(t('home'))}</a>
      </div>`;
    }

    function renderOrder() {
      if (!alive() || !order) return;
      const o = order;
      let html = vhead(t('oTitle'), `${t('orderNo')}: ${o.token}`, '/');
      if (o.status === 'pending_payment') {
        html += payHtml(o) + itemsHtml(o);
      } else if (o.status === 'processing') {
        html += `<div class="card stateCard">
          <div class="stateIcon wait"><span class="spinner"></span></div>
          <h2>${esc(sendingTitle(o))}</h2><p>${esc(t('sendingP'))}</p>
        </div>` + itemsHtml(o);
      } else if (o.status === 'delivered') {
        html += deliveredHtml(o) + codesHtml(o) + itemsHtml(o) + feedbackHtml(o) + actionsHtml(o, true, 'delivered');
      } else {
        const map = {
          failed: ['bad', '✕', 'failed', 'failedSub'],
          cancelled: ['bad', '⏹', 'cancelled', 'cancelledSub'],
          expired: ['bad', '⏰', 'expired', 'expiredSub'],
        };
        const m = map[o.status] || ['bad', '!', 'failed', 'err_default'];
        html += `<div class="card stateCard">
          <div class="stateIcon ${m[0]}">${m[1]}</div>
          <h2>${esc(t(m[2]))}</h2><p>${esc(t(m[3]))}</p>
          ${o.error ? `<p class="small" style="margin-top:6px;opacity:.8">${esc(o.error)}</p>` : ''}
        </div>` + itemsHtml(o) + actionsHtml(o, false, o.status);
      }
      html += `<div id="netErr" class="warn" hidden>⚠️ ${esc(t('pollErr'))}</div>`;
      root.innerHTML = html;
      bindOrder();
      tick();
    }

    async function onSimulate() {
      const btn = root.querySelector('#simPay');
      if (btn) { btn.disabled = true; btn.textContent = '…'; }
      try {
        const res = await api('/api/order/simulate-pay/' + encodeURIComponent(token), { method: 'POST', body: {} });
        if (!alive()) return;
        setOrder(res.order);
      } catch (e) {
        if (!alive()) return;
        if (e.data && e.data.order) setOrder(e.data.order);
        if (e.code !== 'order_expired') toast(errMsg(e.code));
        const b2 = root.querySelector('#simPay');
        if (b2) { b2.disabled = false; b2.textContent = '⚡ ' + t('fakePay'); }
      }
    }

    async function onCancel() {
      const btn = root.querySelector('#cancelOrd');
      if (btn) { btn.disabled = true; btn.textContent = '…'; }
      try {
        const res = await api('/api/order/cancel/' + encodeURIComponent(token), { method: 'POST', body: {} });
        if (!alive()) return;
        setOrder(res.order);
      } catch (e) {
        if (!alive()) return;
        if (e.data && e.data.order) setOrder(e.data.order);
        toast(errMsg(e.code));
        const b2 = root.querySelector('#cancelOrd');
        if (b2) { b2.disabled = false; b2.textContent = t('cancel'); }
      }
    }

    async function onReorder() {
      const r = order && order.reorder;
      if (!r) return;
      const btn = root.querySelector('#reorderBtn');
      const againLbl = order.status === 'delivered' ? t('again') : t('payAgain');
      if (btn) { btn.disabled = true; btn.textContent = t('reordering'); }
      try {
        let res;
        if (r.kind === 'robux') {
          res = await api('/api/order', { method: 'POST', body: { items: r.items, payment_method: 'aba' } });
        } else if (r.kind === 'game') {
          res = await api('/api/games/order', {
            method: 'POST',
            body: { game: r.game, pack_id: r.pack_id, user_id: r.user_id, zone: r.zone, qty: r.qty, payment_method: 'aba' },
          });
        } else if (r.kind === 'key') {
          const body = { product_id: r.product_id, qty: r.qty, payment_method: 'aba' };
          if (r.username) body.username = r.username;
          res = await api('/api/keys/order', { method: 'POST', body });
        }
        if (res && res.token) {
          if (res.order) saveOrderLocal(res.order);
          navigate('/order/' + res.token);
          return;
        }
      } catch (e) {
        toast(errMsg(e.code));
      }
      if (alive() && btn) { btn.disabled = false; btn.textContent = '🔁 ' + againLbl; }
    }

    async function sendFeedback() {
      const ta = root.querySelector('#fbText');
      const errEl = root.querySelector('#fbErr');
      const btn = root.querySelector('#fbSend');
      const chips = t('fbChips');
      const chipText = fbChip != null && Array.isArray(chips) ? chips[fbChip] : '';
      const custom = ta ? ta.value.trim() : '';
      const text = [chipText, custom].filter(Boolean).join(' — ');
      if (errEl) errEl.hidden = true;
      if (text.length < 2) {
        if (errEl) { errEl.textContent = t('fbErr'); errEl.hidden = false; }
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = t('fbSending'); }
      try {
        await api('/api/feedback/' + encodeURIComponent(token), { method: 'POST', body: { text, show: true } });
        if (!alive()) return;
        order.feedback = { text, at: new Date().toISOString() };
        renderOrder();
        toast(t('fbThanks'));
      } catch (e) {
        if (!alive()) return;
        if (e.code === 'feedback_already') {
          order.feedback = { text: '', at: '' };
          renderOrder();
        } else {
          if (errEl) { errEl.textContent = errMsg(e.code); errEl.hidden = false; }
          if (btn) { btn.disabled = false; btn.textContent = t('fbSend'); }
        }
      }
    }

    function bindOrder() {
      const sim = root.querySelector('#simPay');
      if (sim) sim.addEventListener('click', onSimulate);
      const can = root.querySelector('#cancelOrd');
      if (can) can.addEventListener('click', onCancel);
      const re = root.querySelector('#reorderBtn');
      if (re) re.addEventListener('click', onReorder);
      $$('[data-copy]', root).forEach((b) => b.addEventListener('click', async () => {
        const ok = await copyText(b.dataset.copy);
        toast(ok ? t('copied') : b.dataset.copy);
      }));
      const chipBox = root.querySelector('#fbChips');
      if (chipBox) chipBox.addEventListener('click', (e) => {
        const b = e.target.closest('[data-fb]');
        if (!b) return;
        const i = Number(b.dataset.fb);
        fbChip = fbChip === i ? null : i;
        $$('[data-fb]', chipBox).forEach((x) => x.setAttribute('aria-pressed', Number(x.dataset.fb) === fbChip ? 'true' : 'false'));
      });
      const fbBtn = root.querySelector('#fbSend');
      if (fbBtn) fbBtn.addEventListener('click', sendFeedback);
    }

    return { token };
  }

  // ══════════════════════════════════════════════════════════
  //  TRACK
  // ══════════════════════════════════════════════════════════
  function trackRow(o) {
    return `<div class="listRow" data-to="${esc(o.token)}" role="button" tabindex="0">
      <div class="lmain">
        <div class="ltitle">@${esc(o.username)} · ${esc(Number(o.robux).toLocaleString())} R$</div>
        <div class="lsub">#${esc(String(o.token).slice(0, 8))}… · ${esc(fmtDate(o.created_at))}</div>
      </div>
      ${statusBadge(o.status)}
      <span class="lgo">›</span>
    </div>`;
  }

  async function viewCheck(root, alive) {
    await getConfig().catch(() => null);
    if (!alive()) return;

    root.innerHTML = `
      ${vhead(t('trackTitle'), t('checkSub'))}
      <section class="card step">
        <h3><span class="n">1</span>${esc(t('trackByUser'))}</h3>
        <label class="lbl" for="trUser">${esc(t('user'))} (Roblox)</label>
        <input id="trUser" type="text" placeholder="${esc(t('trackUserPh'))}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20">
        <label class="lbl" for="trRobux" style="margin-top:10px">${esc(t('robuxAmount'))}</label>
        <input id="trRobux" type="number" inputmode="numeric" min="1" step="1" placeholder="${esc(t('robuxAmountPh'))}">
        <div class="err" id="trErr" hidden></div>
        <div class="btnRow"><button class="btn wide" id="trBtn" type="button">${esc(t('searchBtn'))}</button></div>
        <div id="trResult"></div>
      </section>
      <section class="card step">
        <h3><span class="n">2</span>${esc(t('myOrders'))}</h3>
        <div class="small muted" style="margin-bottom:6px">${esc(t('saved'))}</div>
        <div id="myList"></div>
      </section>`;

    const userEl = $('#trUser', root), robuxEl = $('#trRobux', root), errEl = $('#trErr', root);
    const btn = $('#trBtn', root), out = $('#trResult', root), myList = $('#myList', root);

    function renderMy() {
      const list = LS.get('mekong.orders', []);
      if (!Array.isArray(list) || !list.length) {
        myList.innerHTML = `<div class="emptyBox">${esc(t('noOrders'))}</div>`;
        return;
      }
      myList.innerHTML = list.map((o) => `<div class="listRow" data-to="${esc(o.token)}" role="button" tabindex="0">
        <div class="lmain">
          <div class="ltitle">${esc(o.title || o.kind)}</div>
          <div class="lsub">#${esc(String(o.token).slice(0, 8))}… · ${fmtUsd(o.price_cents || 0)} · ${esc(fmtDate(o.created_at))}</div>
        </div>
        ${statusBadge(o.status || 'pending_payment')}
        <span class="lgo">›</span>
      </div>`).join('');
    }

    function bindRows(container) {
      container.addEventListener('click', (e) => {
        const row = e.target.closest('[data-to]');
        if (row) navigate('/order/' + row.dataset.to);
      });
      container.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const row = e.target.closest('[data-to]');
        if (row) { e.preventDefault(); navigate('/order/' + row.dataset.to); }
      });
    }
    bindRows(myList);

    async function doTrack() {
      errEl.hidden = true;
      const u = userEl.value.trim().replace(/^@/, '');
      const rb = parseInt(robuxEl.value, 10);
      if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) { errEl.textContent = t('badUser'); errEl.hidden = false; return; }
      if (!Number.isInteger(rb) || rb < 1) { errEl.textContent = t('err_bad_amount'); errEl.hidden = false; return; }
      btn.disabled = true; btn.textContent = t('searching');
      try {
        const res = await api('/api/track', { method: 'POST', body: { username: u, robux: rb } });
        if (!alive()) return;
        const items = res.orders || [];
        out.innerHTML = items.length
          ? `<div class="sec" style="margin:14px 4px 0">${esc(t('searchResult'))}</div>${items.map(trackRow).join('')}`
          : `<div class="emptyBox">${esc(t('searchEmpty'))}</div>`;
        bindRows(out);
      } catch (e) {
        if (!alive()) return;
        errEl.textContent = errMsg(e.code); errEl.hidden = false;
      } finally {
        if (alive()) { btn.disabled = false; btn.textContent = t('searchBtn'); }
      }
    }

    btn.addEventListener('click', doTrack);
    userEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); robuxEl.focus(); } });
    robuxEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doTrack(); } });
    renderMy();
  }

  // ══════════════════════════════════════════════════════════
  //  SUPPORT CHAT
  // ══════════════════════════════════════════════════════════
  const chat = {
    open: false, token: LS.get('mekong.chat', null), lastId: 0, msgs: [], cfg: null,
    polling: false, rateOpen: false, ensuring: null,
  };

  async function chatLoadConfig() {
    if (chat.cfg) return chat.cfg;
    try {
      chat.cfg = await api('/api/chat/config');
    } catch {
      chat.cfg = { greeting: 'Hi! How can we help?', greeting_km: 'សួស្តី! តើមានអ្វីឲ្យយើងជួយ?', support: (state.config && state.config.support) || '' };
    }
    return chat.cfg;
  }

  function chatGreeting() {
    const c = chat.cfg || {};
    if (state.lang === 'km') return c.greeting_km || c.greeting || 'សួស្តី! 👋';
    return c.greeting || 'Hi! 👋';
  }

  async function chatEnsureThread() {
    if (chat.token) return chat.token;
    if (chat.ensuring) return chat.ensuring;
    chat.ensuring = (async () => {
      const res = await api('/api/chat/thread', { method: 'POST', body: { name: 'Customer' } });
      chat.token = res.token;
      LS.set('mekong.chat', chat.token);
      if (res.greeting && res.greeting_km) chat.cfg = { ...(chat.cfg || {}), greeting: res.greeting, greeting_km: res.greeting_km };
      return chat.token;
    })();
    try { return await chat.ensuring; } finally { chat.ensuring = null; }
  }

  function renderChat() {
    const box = $('#chatMsgs');
    if (!box) return;
    const items = [];
    items.push(`<div class="msg them"><span class="who-lbl">${esc(t('chatBot'))}</span>${esc(chatGreeting())}</div>`);
    for (const m of chat.msgs) {
      const mine = m.from === 'customer';
      const label = mine ? '' : `<span class="who-lbl">${esc(m.from === 'admin' ? t('chatAdmin') : t('chatBot'))}</span>`;
      items.push(`<div class="msg ${mine ? 'me' : 'them'}">${label}${esc(m.text)}</div>`);
    }
    if (chat.rateOpen) {
      items.push(`<div class="msg them"><span class="who-lbl">${esc(t('chatRateTitle'))}</span>
        <div class="starsRow">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" aria-label="${n} ★">★</button>`).join('')}</div></div>`);
    }
    box.innerHTML = items.join('');
    box.scrollTop = box.scrollHeight;
  }

  async function chatPollOnce() {
    if (chat.polling || !chat.token) return;
    chat.polling = true;
    try {
      const res = await api('/api/chat/poll?after=' + chat.lastId, { headers: { 'X-Chat': chat.token } });
      const msgs = res.messages || [];
      let changed = false;
      for (const m of msgs) {
        if (m.id <= chat.lastId) continue;
        chat.lastId = m.id;
        chat.msgs.push({ id: m.id, from: m.from, text: m.text });
        changed = true;
        if (m.from === 'admin' && !chat.open) {
          const dot = $('#fabDot'); if (dot) dot.hidden = false;
        }
      }
      if (changed) renderChat();
    } catch (e) {
      if (e.code === 'no_thread') {
        chat.token = null; chat.lastId = 0; chat.msgs = [];
        LS.del('mekong.chat');
        if (chat.open) { try { await chatEnsureThread(); } catch { /* ignore */ } }
      }
    } finally {
      chat.polling = false;
    }
  }

  async function chatOpen() {
    chat.open = true;
    const panel = $('#chat'); if (panel) panel.hidden = false;
    const dot = $('#fabDot'); if (dot) dot.hidden = true;
    renderChat();
    const input = $('#chatInput'); if (input) setTimeout(() => input.focus(), 30);
    try {
      await chatLoadConfig();
      await chatEnsureThread();
      renderChat();
      await chatPollOnce();
    } catch { /* network error: chat stays usable, send will retry */ }
  }

  function chatClose() {
    chat.open = false;
    const panel = $('#chat'); if (panel) panel.hidden = true;
  }

  async function chatSend(ev) {
    ev.preventDefault();
    const input = $('#chatInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try {
      await chatLoadConfig();
      await chatEnsureThread();
      await api('/api/chat/send', { method: 'POST', body: { text, lang: state.lang }, headers: { 'X-Chat': chat.token } });
      await chatPollOnce();
    } catch (e) {
      input.value = text;
      toast(t('chatErr'));
    }
  }

  async function chatRate(n) {
    try {
      await chatEnsureThread();
      await api('/api/chat/rate', { method: 'POST', body: { r: n, note: '' }, headers: { 'X-Chat': chat.token } });
      chat.rateOpen = false;
      renderChat();
      toast(t('chatThanks'));
    } catch { toast(t('chatErr')); }
  }

  function bindChat() {
    const fab = $('#fab'); if (fab) fab.addEventListener('click', () => { if (chat.open) chatClose(); else chatOpen(); });
    const cls = $('#chatClose'); if (cls) cls.addEventListener('click', chatClose);
    const form = $('#chatForm'); if (form) form.addEventListener('submit', chatSend);
    const rateBtn = $('#chatRateBtn');
    if (rateBtn) rateBtn.addEventListener('click', () => {
      chat.rateOpen = !chat.rateOpen;
      renderChat();
    });
    const msgs = $('#chatMsgs');
    if (msgs) msgs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-star]');
      if (b) chatRate(Number(b.dataset.star));
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && chat.open) chatClose(); });
    setInterval(() => {
      if (document.hidden) return;
      if (chat.open || chat.token) chatPollOnce();
    }, 3000);
  }

  // ══════════════════════════════════════════════════════════
  //  Boot
  // ══════════════════════════════════════════════════════════
  function bindChrome() {
    const langBtn = $('#langBtn');
    if (langBtn) langBtn.addEventListener('click', () => {
      state.lang = state.lang === 'km' ? 'en' : 'km';
      LS.set('mekong.lang', state.lang);
      applyStatic();
      renderChat();
      render();
    });
    const themeBtn = $('#themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      LS.set('mekong.theme', state.theme);
      applyStatic();
    });

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-nav]');
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      const href = a.getAttribute('href');
      if (href === location.pathname + location.search) window.scrollTo({ top: 0, behavior: 'smooth' });
      else navigate(href);
    });
    window.addEventListener('popstate', () => render());
  }

  function boot() {
    document.documentElement.setAttribute('data-theme', state.theme);
    bindChrome();
    bindChat();
    applyStatic();
    render();
    // Preload config + chat greeting quietly for later views.
    getConfig().catch(() => {});
    chatLoadConfig().catch(() => {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
