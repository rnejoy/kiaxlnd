public with sharing class RecaptchaController {
    
    @AuraEnabled
    public static Boolean verifyCaptcha(String token) {
        String secretKey = '6Lc8cBMtAAAAAJXczrNr7danrxvZtLc8MTivdF0k'; 
        
        Http http = new Http();
        HttpRequest request = new HttpRequest();
        request.setEndpoint('https://www.google.com/recaptcha/api/siteverify');
        request.setMethod('POST');
        request.setBody('secret=' + secretKey + '&response=' + token);
        
        HttpResponse response = http.send(request);
        return response.getBody().contains('"success": true');
    }
}