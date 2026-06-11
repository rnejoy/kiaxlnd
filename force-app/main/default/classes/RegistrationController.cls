public with sharing class RegistrationController {

    @AuraEnabled
    public static Map<String, String> validateMemberId(String memberId) {
        if (String.isBlank(memberId)) return null;

        List<Contact> contacts = [
            SELECT Id, FirstName, MiddleName, LastName
            FROM Contact
            WHERE Membership_ID__c = :memberId
            LIMIT 1
        ];

        if (contacts.isEmpty()) return null;

        return new Map<String, String>{
            'firstName'  => contacts[0].FirstName  != null ? contacts[0].FirstName  : '',
            'middleName' => contacts[0].MiddleName != null ? contacts[0].MiddleName : '',
            'lastName'   => contacts[0].LastName   != null ? contacts[0].LastName   : ''
        };
    }

    @AuraEnabled
    public static void createRegistration(
        String memberId,
        String firstName,
        String middleName,
        String lastName,
        String email,
        String phoneNumber,
        String preferredStore,
        String model,
        String visitDate,
        String relationship,
        String promoSource
    ) {
        Contact member = [
            SELECT Id
            FROM Contact
            WHERE Membership_ID__c = :memberId
            LIMIT 1
        ];

        Partner_Promo_List__c rec = new Partner_Promo_List__c();

        rec.Name            = firstName + ' ' + lastName;
        rec.Contact_ID__c   = member.Id;
        rec.FirstName__c    = firstName;
        rec.MiddleName__c   = middleName;
        rec.LastName__c     = lastName;
        rec.Email__c        = email;
        rec.PhoneNumber__c  = phoneNumber;
        rec.Preferred_Store__c = preferredStore;
        rec.Model__c        = model;
        rec.Relationship__c     = relationship;
        rec.Promo_Source__c     = promoSource;

        rec.Partnership__c     = 'KIA';

        if (visitDate != null) {
            rec.Visit_Date__c = Date.valueOf(visitDate);
        }

        insert rec;
    }

    @AuraEnabled
    public static Boolean checkExistingRegistration(String memberId) {

        Integer cnt = [
            SELECT COUNT()
            FROM Partner_Promo_List__c
            WHERE Contact_ID__r.Membership_ID__c = :memberId
        ];

        return cnt > 0;
    }

}