# Client School Custom Domain & DNS Setup Guide (Rajesh SaaS Cloud)

> **VPS Server IP:** `66.116.252.191`  
> **Frontend Port:** `19999` | **Backend API Port:** `19998`

---

## Step 1: డొమైన్ ప్యానెల్‌లో DNS `A Record` సెట్ చేయడం

క్లయింట్ స్కూల్ వారు డొమైన్ కొన్న అకౌంట్‌లో (GoDaddy / Hostinger / Namecheap / Cloudflare) **DNS Management** ఓపెన్ చేయండి:
- **GoDaddy:** `My Products` → డొమైన్ పక్కన **`DNS`** (`Manage DNS`) → **`Add New Record`**
- **Hostinger:** `Domains` → డొమైన్ పేరు → **`DNS / Nameservers`** → **`DNS records`**
- **Namecheap:** `Domain List` → `Manage` → **`Advanced DNS`** → **`Add New Record`**
- **Cloudflare:** డొమైన్ సెలెక్ట్ చేసి → ఎడమవైపు **`DNS`** → **`Records`** → **`Add record`**

---

### సందర్భం A: స్కూల్ వారికి ఇప్పటికే వెబ్‌సైట్ ఉంటే — Subdomain పద్ధతి (అత్యంత సురక్షితం)
వారి మెయిన్ వెబ్‌సైట్ (`kalyanihighschool.com`) పాడవకుండా, కేవలం ERP పోర్టల్ కోసం **`portal.kalyanihighschool.com`** (లేదా **`erp.kalyanihighschool.com`**) వాడాలంటే ఈ ఒక్క Record యాడ్ చేయండి:

| Field | Value |
| :--- | :--- |
| **Type** | `A` |
| **Name / Host** | `portal` *(కేవలం `portal` అని మాత్రమే రాయాలి; పూర్తి డొమైన్ రాయవద్దు)* |
| **Points to / IPv4 / Value** | `66.116.252.191` |
| **TTL** | `600` seconds (లేదా `Automatic` / `1/2 Hour`) |

> **లాభం:** వారి పాత వెబ్‌సైట్ యథాతథంగా నడుస్తుంది. ఆ వెబ్‌సైట్ పైన `"Student / Staff Login"` బటన్‌కు `https://portal.kalyanihighschool.com` లింక్ ఇస్తే సరిపోతుంది.

---

### సందర్భం B: పూర్తి కొత్త డొమైన్‌నే ERP కోసం వాడాలనుకుంటే (`kalyanihighschool.com`)
పాత `@` మరియు `www` A-Records (ఉంటే) తొలగించి ఈ **2 A-Records** యాడ్ చేయండి:

1. **Root Domain (`@`):**
   - **Type:** `A`
   - **Name / Host:** `@`
   - **Value / IPv4:** `66.116.252.191`
   - **TTL:** `600` (లేదా Default)
2. **`www.` Subdomain:**
   - **Type:** `A`
   - **Name / Host:** `www`
   - **Value / IPv4:** `66.116.252.191`
   - **TTL:** `600` (లేదా Default)

---

### ముఖ్యమైన జాగ్రత్తలు (Safety Checklist)
1. **`MX` మరియు `TXT` రికార్డులను అస్సలు డిలీట్ చేయవద్దు:** స్కూల్ ఇమెయిల్స్ (`Google Workspace` / `Zoho Mail` / `Webmail`) ఆగిపోకుండా ఉండాలంటే కేవలం `A` రికార్డ్ మాత్రమే మార్చాలి/యాడ్ చేయాలి.
2. **Duplicate IP / `CNAME` / `AAAA` ఉండకూడదు:** ఒకే `Name` (`portal` లేదా `@`) మీద వేరే IP తో పాత `A`, `CNAME`, లేదా `AAAA` (IPv6) రికార్డ్ ఉంటే తొలగించి ఒక్క `66.116.252.191` మాత్రమే ఉంచండి.
3. **Cloudflare Proxy Status:** VPS లో SSL (`Certbot`) ఇన్‌స్టాల్ చేసే ముందు **Grey Cloud (`DNS Only`)** లో ఉంచండి.
4. **Domain Forwarding వాడవద్దు:** `http://66.116.252.191:19999` కు Domain Forwarding పెడితే SSL రాదు మరియు ఆటో-బ్రాండింగ్ పనిచేయదు — ఖచ్చితంగా **`A Record`** మాత్రమే వాడాలి.

---

### DNS కనెక్ట్ అయిందో లేదో చెక్ చేయడం (5–15 నిమిషాల తర్వాత)
- **వెబ్ టూల్:** [https://dnschecker.org](https://dnschecker.org) లో డొమైన్ పేరు టైప్ చేసి `A` సెలెక్ట్ చేసి చెక్ చేస్తే **`66.116.252.191`** గ్రీన్ టిక్ తో కనిపిస్తుంది.
- **PowerShell కమాండ్:**
  ```powershell
  nslookup portal.kalyanihighschool.com
  ```
  `Address: 66.116.252.191` వస్తే Step 1 పూర్తయినట్లే!

---

## తదుపరి స్టెప్పులు (Quick Reference)
- **Step 2 (`Rajesh SaaS Cloud`):** `/saas-login` → `/saas-admin` → `All Client Schools` → ఆ స్కూల్ **Edit** → `Custom Portal URL` లో `portal.kalyanihighschool.com` సేవ్ చేయాలి (`GET /api/saas/tenant-by-host` ఆటోమేటిక్‌గా గుర్తిస్తుంది).
- **Step 3 (VPS Nginx + Free SSL):** Nginx లో `/api` మరియు `/uploads` ను `127.0.0.1:19998` (Backend) కి, మిగతావి `127.0.0.1:19999` (Frontend) కి ప్రాక్సీ చేసి `certbot --nginx -d portal.kalyanihighschool.com` తో `https://` యాడ్ చేయాలి.
- **Step 4 (`axios.ts` Same-Origin Check):** `https://` కస్టమ్ డొమైన్ లైవ్ చేసినప్పుడు Mixed-Content HTTP/HTTPS బ్లాక్ రాకుండా [axios.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/axios.ts) లో కస్టమ్ డొమైన్లకు same-origin `''` (`/api`) వాడేలా అప్‌డేట్ చేయాలి.
