import { LightningElement, track } from 'lwc';
import LANDERS_LOGO from '@salesforce/resourceUrl/landerslogo';
import createRegistration from '@salesforce/apex/RegistrationController.createRegistration';
import validateMemberId from '@salesforce/apex/RegistrationController.validateMemberId';
import checkExistingRegistration from '@salesforce/apex/RegistrationController.checkExistingRegistration';
import RECAPTCHA from '@salesforce/resourceUrl/recaptcha';
import verifyCaptcha from '@salesforce/apex/RecaptchaController.verifyCaptcha';

const BRANCHES = [
    'Balintawak', 'Otis', 'Cebu', 'Alabang', 'Arcovia', 'BGC',
    'Fairview', 'UPTC', 'Angeles', 'Nuvali', 'Aseana', 'Arca',
    'Bacolod', 'Naga', 'Davao', 'Vermosa'
];

const CARS = [
    { label: 'Kia Sonet LX', value: 'Kia Sonet LX', originalPrice: '₱758,000', price: '₱688,000' },
    { label: 'Kia Seltos EX', value: 'Kia Seltos EX', originalPrice: '₱1,198,000', price: '₱1,088,000' }
];

const RELATIONSHIPS = ['Father', 'Mother', 'Wife', 'Husband', 'Son', 'Daughter', 'Brother', 'Sister'];

const PROMO_SOURCES = [
    'Landers Website', 'Landers Mobile App', 'Email', 'SMS', 'Facebook', 'Instagram',
    'TikTok', 'Kia Motors Website', 'Kia Motors Facebook Page', 'In-Store Advertisement',
    'Friend / Family Referral', 'Sales Agent', 'Other'
];

const EMPTY_FORM = () => ({
    memberId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phone: '',
    preferredStore: '',
    carModel: '',
    visitDate: '',
    relationship: '',
    promoSource: ''
});

export default class KiaxlndApplication extends LightningElement {

    landersLogo = LANDERS_LOGO;

    /* ── State ── */
    @track isForm = true;
    @track currentStep = 1;
    @track isReview = false;
    @track isDone = false;

    @track form = EMPTY_FORM();

    @track errorMessage = '';
    @track emailError = '';
    @track phoneError = '';
    @track memberIdStatus = '';

    @track applyingForOthers = false;
    @track captchaToken = '';
    @track _selectedCar = '';

    _contactFirstName = '';
    _contactMiddleName = '';
    _contactLastName = '';

    branchOptions = BRANCHES.map(b => ({ label: b, value: b }));
    carOptions = CARS.map(c => ({ label: c.label, value: c.value }));
    relationshipOptions = RELATIONSHIPS.map(r => ({ label: r, value: r }));
    promoSourceOptions = PROMO_SOURCES.map(s => ({ label: s, value: s }));

    /* Steps */
    get isStepDetails() { return this.isForm && this.currentStep === 1; }
    get isStepPreference() { return this.isForm && this.currentStep === 2; }

    get activeStep1() { return this.currentStep === 1 ? 'step-circle active' : 'step-circle done'; }
    get activeName1() { return this.currentStep === 1 ? 'step-name active' : 'step-name'; }
    get activeStep2() { return this.currentStep === 2 ? 'step-circle active' : 'step-circle'; }
    get activeName2() { return this.currentStep === 2 ? 'step-name active' : 'step-name'; }

    get memberIdChecking() { return this.memberIdStatus === 'checking'; }
    get memberIdValid() { return this.memberIdStatus === 'valid'; }
    get memberIdInvalid() { return this.memberIdStatus === 'invalid'; }
    get memberIdDuplicate() { return this.memberIdStatus === 'duplicate'; }

    get nameFieldsDisabled() { return !this.applyingForOthers; }
    get showRelationship() { return this.applyingForOthers === true; }
    get nameFieldClass() { return this.applyingForOthers ? '' : 'name-field name-field-locked'; }

    handleApplyingForOthersChange(event) {
        this.applyingForOthers = event.target.checked;

        if (!this.applyingForOthers) {
            this.form = {
                ...this.form,
                firstName: this._contactFirstName,
                middleName: this._contactMiddleName,
                lastName: this._contactLastName,
                relationship: ''
            };
        } else {
            this.form = { ...this.form, firstName: '', middleName: '', lastName: '' };
        }
    }

    get carCards() {
        return CARS.map(c => ({
            ...c,
            cardClass: 'car-card' + (this._selectedCar === c.value ? ' car-card-selected' : '')
        }));
    }

    get fullName() {
        return [this.form.firstName, this.form.middleName, this.form.lastName]
            .filter(Boolean)
            .join(' ');
    }

    get carLabel() {
        const match = CARS.find(c => c.value === this.form.carModel);
        return match ? match.label : '—';
    }

    handleCarSelect(event) {
        const selected = event.currentTarget.dataset.value;
        this._selectedCar = selected;
        this.form = { ...this.form, carModel: selected };
    }

    handleChange(event) {
        const field = event.target.dataset.field;
        const value = event.detail?.value ?? event.target.value;
        if (!field) return;

        this.form = { ...this.form, [field]: value };

        if (field === 'memberId') {
            this.memberIdStatus = '';
            this.errorMessage = '';
            this._contactFirstName = '';
            this._contactMiddleName = '';
            this._contactLastName = '';
            this.applyingForOthers = false;

            this.form = {
                ...this.form,
                memberId: value,
                firstName: '',
                middleName: '',
                lastName: ''
            };
        }

        if (field === 'email') {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            this.emailError = value && !emailPattern.test(value)
                ? 'Please enter a valid email address.'
                : '';
        }

        if (field === 'phone') {
            let phone = value.replace(/\D/g, '');
            if (phone.length > 11) phone = phone.substring(0, 11);

            this.form.phone = phone;
            event.target.value = phone;

            this.phoneError =
                phone.length > 0 && phone.length < 11
                    ? 'Phone number must be 11 digits.'
                    : '';
        }
    }

    handleMemberIdBlur() {
        const id = this.form.memberId;
        if (!id) return;

        this.memberIdStatus = 'checking';

        validateMemberId({ memberId: id })
            .then(result => {
                if (!result) {
                    this.memberIdStatus = 'invalid';
                    return;
                }

                return checkExistingRegistration({ memberId: id })
                    .then(alreadyRegistered => {
                        if (alreadyRegistered) {
                            this.memberIdStatus = 'duplicate';
                            return;
                        }

                        this.memberIdStatus = 'valid';

                        this._contactFirstName = result.firstName || '';
                        this._contactMiddleName = result.middleName || '';
                        this._contactLastName = result.lastName || '';

                        if (!this.applyingForOthers) {
                            this.form = {
                                ...this.form,
                                firstName: this._contactFirstName,
                                middleName: this._contactMiddleName,
                                lastName: this._contactLastName
                            };
                        }
                    });
            })
            .catch(() => {
                this.memberIdStatus = 'invalid';
                this.errorMessage = 'Error validating membership ID.';
            });
    }

    handleNextDetails() {
        const f = this.form;
        this.errorMessage = '';

        const missingRelationship = this.applyingForOthers && !f.relationship;

        if (!f.memberId || !f.firstName || !f.lastName || !f.phone || !f.email || missingRelationship) {
            this.errorMessage = 'Please complete all required fields.';
            return;
        }

        this.currentStep = 2;
    }

    handleBackPreference() {
        this.currentStep = 1;
    }

    handleNextPreference() {
        const f = this.form;

        if (!this._selectedCar || !f.preferredStore || !f.visitDate || !f.promoSource) {
            this.errorMessage = 'Please complete all required fields.';
            return;
        }

        this.isForm = false;
        this.isReview = true;
    }

    handleBackReview() {
        this.isReview = false;
        this.isForm = true;
        this.currentStep = 2;
    }

    handleSubmit() {
        if (!this.captchaToken) {
            this.errorMessage = 'Please complete captcha.';
            return;
        }

        verifyCaptcha({ token: this.captchaToken })
            .then(() => createRegistration({
                memberId: this.form.memberId,
                firstName: this.form.firstName,
                middleName: this.form.middleName,
                lastName: this.form.lastName,
                email: this.form.email,
                phoneNumber: this.form.phone,
                preferredStore: this.form.preferredStore,
                model: this.form.carModel,
                visitDate: this.form.visitDate,
                relationship: this.form.relationship,
                promoSource: this.form.promoSource
            }))
            .then(() => {
                this.isDone = true;
                this.isReview = false;
                this.isForm = false;
            })
            .catch(error => {
                this.errorMessage = error?.body?.message || 'Submission failed.';
            });
    }

    handleReset() {
        this.form = EMPTY_FORM();
        this.currentStep = 1;
        this.isForm = true;
        this.isReview = false;
        this.isDone = false;
        this._selectedCar = '';
        this.memberIdStatus = '';
    }

    recaptchaUrl = RECAPTCHA;

    connectedCallback() {
        window.addEventListener('message', (event) => {
            if (event.data.type === 'recaptcha') {
                this.captchaToken = event.data.token;
            }
        });
    }
}