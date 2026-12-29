// Script Properties needed: TOKEN, DOC_ID, EMAIL
function doPost(e) {
  const reply = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const p = PropertiesService.getScriptProperties();
  const d = JSON.parse(e.postData.contents);
  if (!p.getProperty('TOKEN') || d.token !== p.getProperty('TOKEN')) return reply({ok: false, error: 'bad token'});
  delete d.token;
  DocumentApp.openById(p.getProperty('DOC_ID')).getBody().appendParagraph(JSON.stringify(d, null, 2));
  GmailApp.createDraft(p.getProperty('EMAIL'),
    'Weekly Product Pulse + Customer Clarification — ' + d.date,
    d.weekly_pulse + '\n\n--- Support snippet ---\n' + d.explanation_bullets);
  return reply({ok: true});
}
