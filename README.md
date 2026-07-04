# Bank SMS Parser - Take-Home Assignment Submission

An optimized React Native Android application utilizing a native Kotlin processing layer to parse Indian transactional banking SMS messages with strict false-positive prevention constraints.

---

## 1. How to Run

### Local Compilation Environment

Execute the following commands from the root directory of the workspace to initialize dependencies and launch the compiler instance:

```bash
# Install node packages and native dependencies
yarn install

# Run the compilation sequence and boot up the Android application emulator
yarn android
```

### Execution of Test Suite

To verify the native core parsing functionality against the validation matrix, navigate to the `android` folder and execute the local Gradle unit testing task inside your Windows PowerShell terminal:

```powershell
cd android
.\gradlew :app:testDebugUnitTest
```


> **Note**: The `android/gradle.properties` file contains the following line pointing Gradle to a specific local JDK installation:
> ```properties
> org.gradle.java.home=C:\\Program Files\\Java\\jdk-17.0.2
> ```
> This path is specific to the machine this project was developed on and may not exist on your system. If the build fails due to a Java home error, either update the path to match your local JDK 17 installation or remove the line entirely to let Gradle fall back to its default/auto-detected JDK.

---

## 2. Parsing Architecture

The application splits responsibilities to maximize processing speeds and prevent main-thread UI freezing:

- **JavaScript Layer**: Acts purely as a passive rendering interface. It passes the local `samples.json` payload across the React Native asynchronous bridge string array format and renders the final returned state machine array.
- **Kotlin Native Module Layer (`BankSmsParserModule`)**: Intercepts the array data format, unmarshalls the components into native memory configurations, and pushes each string into the core processing engine.
- **Decoupled Parser Core (`SmsEngine`)**: Operates sequentially. A string is first verified for structural damage. Next, it runs through explicit keyword validation trees. If an exclusion phrase triggers a match, execution breaks early to completely avoid false positives.
- **Configuration Layer (`ParserConfig`)**: Keeps parsing rules out of code logic. Keyword validation tokens, licensed corporate entity names, and currency expressions are handled as distinct data rules. Adding support for a brand new bank involves extending data arrays in `ParserConfig.kt` without changing any runtime engine code.

---

## 3. Confidence Scoring Model

The core tracking module uses a strict, deductive penalty scoring framework to guarantee safety when dealing with ambiguous data formats:

- **High Certainty (0.95 - 1.00)**: Assigned to clearly structured strings that contain explicit issuer names, matching numeric values, clear transaction directions, and precise date tokens.
- **High-Confidence Exclusion (0.95)**: Triggered when an explicit exclusion keyword (such as OTP or account balances) matches. The system is highly confident that these messages should not count as credit card spending.
- **Deductive Quality Reductions**: If a message looks like a credit card spend but is missing critical fields, its confidence score drops:
  - Missing a verified date token: **-0.10**
  - Unidentified terminal merchant (falling back to generic placeholder): **-0.15**
  - Undetected licensed bank name: **-0.30**
- **Malformed Truncation (0.10)**: Truncated text arrays or data blocks under 15 characters immediately drop to a score of 0.10 and receive an automatic `MALFORMED_SMS` exclusion status.

---

## 4. Samples Strained Under Ambiguity

During parsing validation, specific real-world text variants created edge-case challenges:

- **Sample 1** (`Sent Rs.450.00 From HDFC Bank A/C *4521...`): The text ends with instructions to block a credit card if the activity was fraudulent. However, the prefix string contains explicit indicators of a bank account withdrawal (`A/C *4521`) rather than a card swipe. The parser safely triggers a savings account exclusion to avoid a false positive spend calculation.

- **Sample 3** (`ICICI Bank Acct XX123 debited... & credited to UPI/...`): This text flags two distinct rule triggers simultaneously (`SAVINGS_ACCOUNT` and `UPI_BANK_ACCOUNT`). By placing `UPI_BANK_ACCOUNT` higher in the list layout priority inside `ParserConfig.exclusions`, the parser avoids classification collisions and attributes the exclusion to UPI cleanly.

- **Sample 8 & 9** (Fintech Co-Branded Issuers): Messages from Edge Federal Bank and BOBCARD One contain multi-layered brand signatures. A naive parser might look at the merchant metadata context and assign ownership to "Jupiter" or "One". The rule engine handles this by scanning the text body for corporate entities, accurately mapping them back to their licensed issuers: Federal Bank and Bank of Baroda.

- **Sample 17** (`...converted to EMI...`): This contains an active credit card transaction amount, but represents a secondary financial structuring update (EMI breakdown conversion) rather than a clean, primary card swipe. Counting this alongside the original point-of-sale swipe would double-count the user's spending. The engine catches this by assigning it a high-priority `EMI_CONVERSION` exclusion tag.

---

## 5. What I Would Do Differently with a Full Week

If given an extended production development cycle, the application would be upgraded with the following improvements:

- **Deterministic State-Machine Rule Engine**: Replace standard regex evaluation arrays with a fast, tokenized lexical analyzer to completely avoid potential Regex Denial of Service (ReDoS) vulnerabilities.
- **Advanced Merchant Normalization Maps**: Add a string distance sorting module (like a Jaro-Winkler distance mapping system) to clean up raw merchant fields (e.g., converting variations like `SWIGGY-BANGALORE`, `SWIGGY_APP`, and `SWIGGY` into a unified `SWIGGY` merchant identity).
- **Local Database Synchronization Cache**: Add a Room database to cache parsed message hashes, ensuring rapid data loading and preventing reprocessing of historical logs.
- **Fuzzy Date Extraction Parsing**: Build a smart contextual date processor capable of handling complex temporal strings like "yesterday", "today", or standalone day notations (e.g., "3rd April").

---

## 6. Production Android Design Note

### Scale and Lifecycle Management in Commercial Operating Environments

Transitioning this local parsing module into a reliable background processing engine for live devices requires navigating platform privacy constraints, background execution rules, and non-standard manufacturer battery optimizations.

### Runtime Permissions & Play Store Regulatory Alignment

To track incoming messages automatically, an app needs the `READ_SMS` and `RECEIVE_SMS` permissions. Google Play Store developer guidelines strictly control these permissions. Finance apps can qualify for an exception under the Financial Services/Personal Finance Management (PFM) category by demonstrating that automated transaction tracking is core to the app's functionality.

If a user denies this permission during onboarding, the app must adapt gracefully. It should hide automatic tracking features and offer user-driven alternatives, such as manual transaction logging or official PDF statement uploads.

### Incremental Sync Architecture & Duplicate Protection

To run efficiently without draining batteries, the app must process messages incrementally:

1. **Initial Onboarding**: Query the system SMS Content Provider (`content://sms/inbox`) for a bounded historical period (e.g., the last 30 days).
2. **Incremental Scans**: Record the highest system message ID and timestamp inside a secure local Room database table. Future queries use filter conditions where `date > last_synced_timestamp`.
3. **Idempotency Safeguard**: System IDs can shift during cloud backups or device upgrades. To prevent duplicate data, generate a unique SHA-256 hash from the combined `timestamp + sender_address + body_text` of each message. This hash acts as a unique database constraint to ensure each transaction is logged exactly once.

### Real-Time Background Execution Paths (30-Second Budget)

To display a contextual optimization alert within 30 seconds of a user swiping their card, the app must use an optimized background execution chain:

```
[Incoming SMS Intent]
         │
         ▼
[Static BroadcastReceiver] ───► Launches ───► [Foreground Service (dataSync)]
         │                                               │
(Wakes up process; max 10s)                    (Local Parsing execution)
                                                         │
                                                         ▼
                                             [Trigger Local Notification]
```

**What Works (Under 15 Seconds)**: A manifest-declared `BroadcastReceiver` configured to listen for `Telephony.SMS_RECEIVED`. When an SMS arrives, the system wakes up the app's process even if it was closed or inactive. Because receivers are limited to 10 seconds of execution time, it must quickly pass the raw intent data to a Foreground Service configured with the modern `dataSync` attribute type. This keeps the app active in the background long enough to parse the message locally and fire a system notification.

**What Fails the Budget**: Standard `WorkManager` queues do not work for real-time alerts. Job scheduling is subject to OS batching, app standby categories, and power management constraints, meaning a job might wait in the queue for minutes or hours if the phone is idle. Similarly, a `ContentObserver` fails because it stops working the moment the operating system terminates the app process due to memory constraints.

### Overcoming Indian OEM Aggressive Process Mitigation

The open-source Android codebase includes power-saving tools like Doze Mode and Standby Buckets. However, major manufacturers in India—including Xiaomi (HyperOS/MIUI), Realme, OPPO (ColorOS), Vivo (FuntouchOS), and OnePlus (OxygenOS)—layer non-standard, aggressive battery optimization software over the OS. These custom skins routinely terminate background processes, block broadcast receivers, and ignore standard foreground service rules.

**OEM Technical Roadblocks**

- **Autostart Restrictions**: On Xiaomi, OPPO, and Vivo devices, apps cannot launch from a system broadcast event unless the user manually enables an "Autostart" or "Background Auto-Launch" setting. If disabled, the app never receives the `SMS_RECEIVED` intent.
- **Process Termination**: Device software monitors background usage and will forcibly terminate unwhitelisted apps, clearing active alerts and background services.

**Mitigation and UX Strategy**

To make background tracking reliable, the app must actively help users configure their devices:

- **Manufacturer Detection**: Check `android.os.Build.MANUFACTURER` at startup to identify the active OS skin.
- **Contextual Onboarding**: Before requesting the system SMS permission, show an explicit settings checklist tailored to that manufacturer. Use custom walkthrough visuals or precise native screenshots to show the user exactly how to update their settings.
- **Direct OS Deep Linking**: Provide action buttons that link directly to the device's hidden system settings screens (such as targeting Xiaomi's security center autostart manager intent). This lets users easily enable Autostart and set battery usage rules from "Optimized" to "No Restrictions".

---

## 7. AI Tool Usage Documentation

**Tools Used**: Gemini 1.5 Pro & Claude 3.5 Sonnet.

**Automated Code**: AI was used to write the UI, generate test cases, draft this README, and extract/format the sample SMS data.

**Manual Revisions**:
- Hand-tuned the date converter logic (`parseIsoDate`) to properly handle distinct Indian banking date formats.
- Adjusted the text processing sequence to ensure exclusion rules are checked first to eliminate false-positive calculations.
- Manually resolved missing test dependencies by injecting `testImplementation("junit:junit:4.13.2")` into the app module's Gradle configurations.
- Reordered exclusion token listings to correctly resolve a sorting priority bug that caused Sample 3 to fail validation benchmarks.