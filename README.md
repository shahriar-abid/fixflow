# FixFlow

FixFlow is a property maintenance website for Shapla Properties Ltd., a company that runs residential buildings in Dhaka.

A resident reports a problem in their flat or in a common area. The building manager approves it and sends it to a vendor. The vendor's technician visits, gives a quote and does the repair. At the end the resident confirms that it is fixed.

- **Course:** CSE471 (System Analysis and Design), BRAC University, Fall 2026
- **Section and group:** Lab Section 01, Group 02
- **Live site:** https://fixflow-m11j.onrender.com (the first load can take about a minute)

## Team

| Member | Name | ID | Area |
| --- | --- | --- | --- |
| Member-1 | Md Al Shahriar Abid | 23301613 | Resident side |
| Member-2 | Kazi Mine Rahman | 23301210 | Dispatch and field work |
| Member-3 | Moriom Binte Abdul Malek | 23301359 | Building and assets |
| Member-4 | Mohammad Bin Kamal | 22201564 | Vendors and money |

## User roles

There is no public sign up. Accounts are created by the admin, a manager or a vendor.

| Role | What they do |
| --- | --- |
| Admin | Adds buildings and managers |
| Manager | Runs a building, approves requests and works with vendors |
| Resident | Lives in a flat, reports problems and follows them |
| Owner | Owns one or more flats |
| Vendor | Repair company that gets the jobs |
| Technician | Works for a vendor, inspects, quotes and repairs |

## Features

### Member-1: Md Al Shahriar Abid

- **Module 1:** Residents report a problem with photos, category and priority. They can edit or cancel it before it is approved.
- **Module 2:** Status timeline, request filters, comments, and a "Me too" button for common-area problems.
- **Module 3:** Residents confirm the repair, rate it, or reopen it within 7 days. Notifications also go to Telegram.

### Member-2: Kazi Mine Rahman

- **Module 1:** Managers approve or reject requests and send them to a vendor. The vendor assigns a technician.
- **Module 2:** Vendors schedule visits, and a technician cannot be booked twice at the same time. Residents can ask for another time.
- **Module 3:** Technician schedule with Google Calendar sync, work reports with labour hours, parts and photos, and building inspections based on the weather forecast.

### Member-3: Moriom Binte Abdul Malek

- **Module 1:** Managers add and manage building assets, with warranty status and next service date.
- **Module 2:** Spare parts stock with stock history and low stock warning.
- **Module 3:** QR code and repair history for each asset, daily maintenance emails, automatic requests when a service is due, and maintenance posts and polls.

### Member-4: Mohammad Bin Kamal

- **Module 1:** Vendor list, technician accounts and quotes. A quote can be accepted, rejected or countered.
- **Module 2:** Estimated and actual cost of each job, extra cost approval, vendor payments and the building fund.
- **Module 3:** AI suggestion for category, priority and summary (Gemini), and an analytics page with CSV download.

### Extra features

We added these after the three modules:

- Buildings, flats and move-in check
- Rent, service charge and repair bills
- Notices, complaints, meetings and the building committee
- A home page for each role

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas with Mongoose
- **Login:** JWT and bcrypt
- **Other services:** Cloudinary (photos), Telegram Bot, Google Calendar, WeatherAPI.com, Resend (email), Google Gemini

## Test accounts

The password for all accounts is `Pass@1234`.

| Role | Name | Email |
| --- | --- | --- |
| Admin | Shapla Properties Ltd. | admin@fixflow.test |
| Manager | Farhana Akter | farhana@fixflow.test |
| Resident | Rahim Uddin (flat 5B) | rahim@fixflow.test |
| Resident | Tania Sultana (flat 6B) | tania@fixflow.test |
| Resident | Sabbir Ahmed (flat 3A) | sabbir@fixflow.test |
| Resident | Mahmud Hasan (flat 4A) | hasan@fixflow.test |
| Resident | Mitu Das (flat 9B) | mitu@fixflow.test |
| Owner | Nusrat Jahan (flats 5B and 7A) | nusrat@fixflow.test |
| Vendor | CoolAir Solutions | coolair@fixflow.test |
| Vendor | PipeFix BD | pipefix@fixflow.test |
| Vendor | Volt Electric Services | volt@fixflow.test |
| Vendor | LiftTech Engineering | lifttech@fixflow.test |
| Technician | Karim Hossain (CoolAir) | karim@fixflow.test |
| Technician | Jamal Uddin (CoolAir) | jamal@fixflow.test |
| Technician | Rana Mia (PipeFix) | rana@fixflow.test |
| Technician | Sohel Rana (Volt) | sohel@fixflow.test |
| Technician | Imran Kabir (LiftTech) | imran@fixflow.test |
