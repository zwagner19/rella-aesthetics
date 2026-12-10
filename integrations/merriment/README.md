# Rella holiday giveaway connection

The branded website validates the entry and posts it to the existing Google Form through the event owner's Apps Script. Google Form responses remain the entry record. The covered card opens only after the response is confirmed. The offer log records the code, Google Forms response ID, category, and booking deadline.

The December 10 drawing offers 150 units of Dysport per winner for six winners and one face-only SkinPen microneedling treatment per winner for two winners. Each new card has nine squares with three 25%-off tiles for the entry's choice, two for the other current service, and four decorative Rella love tiles. The third matching discount tile unlocks the guaranteed bonus and starts a fixed 24-hour booking deadline. All tiles then uncover. Previously issued cards retain their board and offer.

Run the owner-only `updateDecember10Giveaway` function after updating the script. It updates the existing form's title, description and two prize choices, preserves existing responses and optional marketing, and connects a response spreadsheet if one is not already linked. Its dated Entries tab shows December 10 responses for the two exact current prize labels and excludes names beginning `TEST —`. The dated Prizes tab records the six Dysport and two SkinPen winners and counts entries; it does not select winners. If the native response sheet is still initializing, run `refreshDecember10ResponseViews` afterward.

## Connect the existing form

1. Use a Google Apps Script project owned by the same account as the event form. Copy in `Code.gs`.
2. Choose `authorizeRellaGiveaway` in the editor and run it. The owner reviews Google's Forms and Sheets authorization request. After approval, the function validates the existing form, saves its ID, creates a private offer spreadsheet with Pacific time, and prepares the log. Existing spreadsheet configuration is reused.
3. Set the script property `MERRIMENT_FORMS_BRIDGE_SECRET`. Generate the secret as 32 random bytes encoded as lowercase hexadecimal. Keep it out of source control and logs. Staff who verify offers need access to the private offer sheet.
4. Deploy the script as a web app that executes as the owner. The web app accepts requests from the Rella server using the shared signature.
5. Set `MERRIMENT_FORMS_BRIDGE_URL` to the deployed Apps Script web app URL and set `MERRIMENT_FORMS_BRIDGE_SECRET` in the Rella Vercel project. Without both settings, the event page continues serving the existing embedded entry form.
6. On a staging deployment with a test form and private test sheet, submit an entry with marketing unchecked. Confirm it appears once in the form response list, opens one scratcher, and creates one offer after three matches. Reload the card and confirm the code and deadline are identical.

## Use an offer

The guest's **Book now** button opens Rella booking with the service from their entry. The event defaults to Vacaville. Dysport opens the live Botox/Dysport new-client appointment; SkinPen opens SkinPen Microneedling. Legacy cards retain their existing service mappings. The guest's offer code stays visible so staff can apply the discount.

Look up the guest's code in **Scratcher offers**. Verify the category and whether the appointment was booked by the recorded deadline. Record the booking time in **Booked at** so staff can identify a previously used code.

Use `/merriment-on-main` on the Rella website for QR and NFC enrollment. Direct Google Forms links end on Google's confirmation screen.
