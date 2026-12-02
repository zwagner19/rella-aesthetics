# Merriment on Main scratcher connection

The branded website validates the entry and posts it to the existing Google Form through the event owner's Apps Script. Google Form responses remain the entry record. The covered card opens only after the response is confirmed. The offer log records the code, Google Forms response ID, category, and booking deadline.

Each new card has nine squares with three 25%-off tiles for the entry's choice and two for each of the other three giveaway choices. The card states that the 25% bonus is guaranteed and the entry determines the offer. The third matching discount tile unlocks the bonus and starts a fixed 24-hour booking deadline. All tiles then uncover. Previously issued cards retain their board and offer.

## Connect the existing form

1. Use a Google Apps Script project owned by the same account as the event form. Copy in `Code.gs`. Use a private Google spreadsheet accessible to the event owner and the staff who verify offers.
2. Set the script properties `MERRIMENT_FORM_ID`, `MERRIMENT_OFFER_SHEET_ID`, and `MERRIMENT_FORMS_BRIDGE_SECRET`. Generate the secret as 32 random bytes encoded as lowercase hexadecimal. Keep it out of source control and logs.
3. The owner authorizes Forms and Sheets access in Google. Run `prepareOfferLog` in the editor to validate the original form fields and set up the offer sheet. Set the offer sheet time zone to Pacific so booking staff see the same deadline as guests.
4. Deploy the script as a web app that executes as the owner. The web app accepts requests from the Rella server using the shared signature.
5. Set `MERRIMENT_FORMS_BRIDGE_URL` to the deployed Apps Script web app URL and set `MERRIMENT_FORMS_BRIDGE_SECRET` in the Rella Vercel project. Without both settings, the event page continues serving the existing embedded entry form.
6. On a staging deployment with a test form and private test sheet, submit an entry with marketing unchecked. Confirm it appears once in the form response list, opens one scratcher, and creates one offer after three matches. Reload the card and confirm the code and deadline are identical.

## Use an offer

The guest's **Book now** button opens Rella booking with the service from their entry. The event defaults to Vacaville. Deluxe HydraFacial and SkinPen open as their exact treatments in the existing in-site booking flow. The laser choice opens full-face CoolPeel. Weight loss opens the dedicated weight-loss consultation page. The guest's offer code stays visible so staff can apply the discount.

Look up the guest's code in **Scratcher offers**. Verify the category and whether the appointment was booked by the recorded deadline. Record the booking time in **Booked at** so staff can identify a previously used code.

Use `/merriment-on-main` on the Rella website for QR and NFC enrollment. Direct Google Forms links end on Google's confirmation screen.
