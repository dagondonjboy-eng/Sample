# TimeKeep Payroll v58 Modular

This modular GitHub Pages build was reconstructed from the latest v58 changes:

- Soft delete / hide employee
- Team Timesheets hides deleted employees
- Permanent Delete Data button
- Firebase Functions callable integration for `deleteAuthUser`

Deploy by uploading this folder contents to your GitHub repository root and enabling GitHub Pages from `main` / root.

Cloud Functions must be deployed separately with Firebase CLI.


### My Timesheet Single Custom Calendar
- Removed the browser/native date picker by changing the date jump field to a readonly text field.
- Kept only one date selection module: the custom Select Timesheet Date popup.
- The date field now opens the custom calendar only, with keyboard and screen reader support.
