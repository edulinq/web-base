import * as icons from '../render/icons';
import * as timestamp from './timestamp';

// A custom function for validating input values.
// Return the error message, or undefined if there is no error.
// When `onlyMessage` is true, do not set error messages in the DOM, only return them.
type InputValidationFunction = (field: Field, onlyMessage: boolean) => string | undefined;

// A custom function for extracting a value from a field.
type InputExtractionFunc = (field: Field) => any;

// A custom function for cleaning a value extracted from a field.
type InputCleaningFunc = (value: any) => any;

// A callback for when a field set submit button is clicked.
type FieldSetSubmitCallback = (values: Record<string, any>, fieldSet: FieldSet) => void;

class FieldOptions {
    // An optional name that will be attached to the field instance container and input (if it exists).
    // This is traditionally the name/key that is sent on form submit.
    name: string | undefined = undefined;

    // An optional label for the input.
    // Although optional, labels carry with them important functionality for things like:
    // showing that a field is required, having a place to mark a grouping as collapsible, and a place to put a tooltip icon.
    // It is strongly suggested to use a label.
    label: string | undefined = undefined;

    // The ordering value for the label.
    // The lower the value, the earlier the element is located.
    // The fields core elements (where input happens) is always at value 0 (zero).
    // Negative values are allowed.
    // A undefined/null value indicates that the element should be left out.
    labelOrdering: number | undefined = -10;

    // A textual description of this field shown to the user.
    description: string | undefined = undefined;

    // The ordering value for the field description.
    // See `labelOrdering` for a discussion of what this value means.
    descriptionOrdering: number | undefined = -5;

    // Include the description as a tooltip instead of a normal label.
    descriptionTooltip: boolean = false;

    // The ordering value for the field error.
    // See `labelOrdering` for a discussion of what this value means.
    errorOrdering: number | undefined = 10;

    // Validate this field when it loses focus.
    validateOnFocusOut: boolean = true;

    // An optional default value for the field.
    // Users should prefer `null` to represent nil values, as `undefined` will generally be used internally to represent no set value.
    defaultValue: any | undefined = undefined

    // If this field must be non-empty during validation.
    required: boolean = false;

    // Placeholder text to display (if possible).
    placeholder: string | undefined = undefined;

    // An optional function to call instead of standard validation on a field's value.
    inputValidationFunc: InputValidationFunction | undefined = undefined;

    // An optional function to call instead of standard value extraction (getting a value from HTML elements).
    inputExtractionFunc: InputExtractionFunc | undefined = undefined;

    // An optional function to clean a value extracted from a field.
    inputCleaningFunc: InputCleaningFunc | undefined = undefined;

    // Additional classes to attach to the main field element.
    extraClasses: Array<string> | DOMTokenList = [];

    // A dataset to attach to the main field element.
    dataset: Record<string, string> = {};
}

// A general representation of a user input field.
// Once constructed, an object will already be associated with an HTML element (accessible via element),
// and will therefore have a value available.
// It is up to the caller to place the element in their target parent element.
abstract class Field {
    // The total number of Fields created.
    // Used to create unique IDs for each field instance.
    private static counter: number = 0;

    // A unique (within this system) ID for this instance.
    id: string;

    // The options for this field.
    options: FieldOptions;

    // The element reference for the container that houses any input elements and labels.
    element: HTMLElement;

    constructor(options: FieldOptions = new FieldOptions(), setupArgs: any = undefined) {
        // A unique (within this system) ID for this instance.
        this.id = `edq-field-${Field.counter++}`;

        this.options = Object.assign(new FieldOptions(), options);

        this.constructionSetup(setupArgs);

        this.element = this.createContainerElement();
    }

    // A chance for children to insert code between core construction (e.g., setting id and options),
    // and constructing element (this.createContainerElement()).
    constructionSetup(setupArgs: any) {
    }

    // Get the name of this field as a string.
    // If the name is undefined, return an empty string.
    getName(): string {
        if (this.options.name == null) {
            return '';
        }

        return this.options.name;
    }

    // Create the HTML element for the container of this field.
    protected createContainerElement(): HTMLElement {
        let labelElement = undefined;
        if (this.options.label != null) {
            labelElement = document.createElement('label');
            labelElement.htmlFor = this.id;
            labelElement.innerText = this.options.label;

            if ((this.options.description != null) && this.options.descriptionTooltip) {
                let tooltipElement = icons.getElement('c-question', this.options.description, ['tooltip']);
                labelElement.appendChild(tooltipElement);
            }

            if (this.options.required) {
                labelElement.innerHTML += ' <span class="required">*</span>'
            }

            this.finalizeLabel(labelElement);
        }

        let descriptionElement = undefined;
        if ((this.options.description != null) && !this.options.descriptionTooltip) {
            descriptionElement = document.createElement('label');
            descriptionElement.classList.add('description');
            descriptionElement.innerText = this.options.description;
        }

        let errorElement = document.createElement('div');
        errorElement.classList.add('error-message');
        errorElement.classList.add('hidden');

        let element = document.createElement('div');
        element.classList.add('edq-field');
        element.classList.add(`edq-field-${this.constructor.name.toLowerCase().replace(/field$/, '')}`);

        element.classList.add(...this.options.extraClasses);
        Object.assign(element.dataset, this.options.dataset);

        if (this.options.name != null) {
            element.setAttribute('name', this.options.name);
        }

        if (this.options.validateOnFocusOut) {
            let field = this;
            element.addEventListener('focusout', function(event) {
                field.validateInput();
            });
        }

        let orderedChildren = this.orderContainerElements(this.createInnerElements(), labelElement, descriptionElement, errorElement);
        element.replaceChildren(...orderedChildren);

        return element;
    }

    // Order all the elements that go into a main field container element.
    // All moveable elements are given a numeric ordering value in the options (the inner elements always has a 0 value).
    // Existing elements are simply sorted (in ascending order) according to those values.
    protected orderContainerElements(
            innerElements: Array<HTMLElement>,
            labelElement: HTMLElement | undefined,
            descriptionElement: HTMLElement | undefined,
            errorElement: HTMLElement | undefined,
            ): Array<HTMLElement> {
        let orderingElements: Array<[number, HTMLElement]> = [];

        // Note the Array.sort() is stable, so ordering within child elements is fine.
        for (const innerElement of innerElements) {
            orderingElements.push([0, innerElement]);
        }

        let pairs: Array<[number | undefined, HTMLElement | undefined]> = [
            [this.options.labelOrdering, labelElement],
            [this.options.descriptionOrdering, descriptionElement],
            [this.options.errorOrdering, errorElement],
        ];

        for (const [value, element] of pairs) {
            if ((element != null) && (value != null)) {
                orderingElements.push([value, element]);
            }
        }

        orderingElements.sort(function(a, b) {
            return a[0] - b[0];
        });

        return orderingElements.map(([value, element]) => element);
    }

    // Allow children to many any adjustments to the field's label.
    protected finalizeLabel(labelElement: HTMLElement): HTMLElement {
        return labelElement;
    }

    // Get the value of this field.
    getValue(): any {
        let value: any = undefined;
        if (this.options.inputExtractionFunc != null) {
            value = this.options.inputExtractionFunc(this);
        } else {
            value = this.getInnerValue();
        }

        if (this.options.inputCleaningFunc != null) {
            value = this.options.inputCleaningFunc(value);
        }

        return value;
    }

    // Get all values represented by this field.
    // By default, this will just be the value returned by getValue() keyed by the field's name.
    // Undefined/null names are not returned.
    //
    // While getValue() returns a single value the field wants to supply,
    // getValues() returns all values the fields wants to represent along with the keys that should be used to represent them.
    // This plays an important role in container classes (e.g., FieldSet and FieldGrouping),
    // since they provided keys will be used at the parent level.
    getValues(): Record<string, any> {
        if (this.options.name == null) {
            return {};
        }

        return {
            [this.options.name]: this.getValue(),
        }
    }

    // Validate the current input for this field and return any validation error message.
    validateInput(ignoreExternalFunc: boolean = false, onlyMessage: boolean = false): string | undefined {
        let message: string | undefined = undefined;
        if (!ignoreExternalFunc && (this.options.inputValidationFunc != null)) {
            message = this.options.inputValidationFunc(this, onlyMessage);
        } else {
            message = this.validateInnerInput(onlyMessage);
        }

        if (onlyMessage) {
            return message;
        }

        let errorElement = this.element.querySelector<HTMLElement>('.error-message') as HTMLElement;

        // If there is no validation error (message), clear any existing errors.
        // Otherwise, replace any existing errors and ensure the error area is shown.
        if (message == null) {
            errorElement.innerText = '';
            errorElement.classList.add('hidden');
        } else {
            errorElement.innerText = message
            errorElement.classList.remove('hidden');
        }

        return message;
    }

    // Get all the names represented by this field.
    // This should include the field's name and any other names that may be used in getValues().
    // Undefined/null names are not returned.
    getInnerNames(): Array<string> {
        if (this.options.name == null) {
            return [];
        }

        return [this.options.name];
    }

    // Set the value (all the way to the DOM-level) for this field.
    // The value passed in should match the value returned from getValue().
    abstract setValue(value: any): void;

    // Create inner HTML elements (not the container or label).
    protected abstract createInnerElements(): Array<HTMLElement>;

    // Fetch the value from the inner HTML elements.
    protected abstract getInnerValue(): any;

    // Validate that the current value for this input is valid.
    // Return the error message, or undefined if there is no error.
    // When `onlyMessage` is true, do not set error messages in the DOM, only return them.
    protected abstract validateInnerInput(onlyMessage: boolean): string | undefined;
}

class FieldSetOptions {
    // Include a submit button with this field set.
    includeSubmitButton: boolean = true;

    // The text for the submit button.
    submitButtonText: string = 'Submit';

    // If true, put the submit button (if it appears) before the input elements.
    // Otherwise, put it last.
    submitButtonFirst: boolean = true;

    // If true, disable the submit button when any of the contained fields fail validation.
    submitButtonDisableWhenInvalid: boolean = true;

    // A callback for when the submit button is pressed.
    submitCallback: FieldSetSubmitCallback | undefined = undefined;
}

// A collection of fields.
// Each field MUST have a unique `name` member,
// which will be used as the key for the field when fetching values.
// The fields will be presented in the order they are received.
class FieldSet {
    // The field instances contained in this object.
    fields: Array<Field>;

    options: FieldSetOptions

    // The HTML element for this collection.
    element: HTMLElement;

    constructor(fields: Array<Field>, options: FieldSetOptions = new FieldSetOptions()) {
        this.fields = fields;
        this.options = Object.assign(new FieldSetOptions(), options);

        this.element = document.createElement('fieldset');
        this.element.classList.add('edq-fieldset');

        ensureFieldNames(fields, 'FieldSet');

        let children = [];
        for (const field of fields) {
            children.push(field.element);
        }

        if (this.options.includeSubmitButton) {
            let button = document.createElement('button');
            button.classList.add('submit');
            button.innerText = this.options.submitButtonText;

            // Register the submission button callback.
            if (this.options.submitCallback != null) {
                let self = this;
                button.addEventListener('click', function(event) {
                    if (self.options.submitCallback == null) {
                        return;
                    }

                    let values = self.getValues();
                    self.options.submitCallback(values, self);
                });
            }

            // Handle disabling/enabling the button based on if the fields are valid.
            if (this.options.submitButtonDisableWhenInvalid) {
                button.disabled = (this.validateInputs(true).length != 0);

                let self = this;
                this.element.addEventListener('change', function(event) {
                    let messages = self.validateInputs(true);
                    if (messages.length == 0) {
                        button.disabled = false;
                    } else {
                        button.disabled = true;
                    }
                });
            }

            if (this.options.submitButtonFirst) {
                children.unshift(button);
            } else {
                children.push(button);
            }
        }

        this.element.replaceChildren(...children);
    }

    // Validate all inputs and get a list of any errors.
    // If the list is empty, then there are no errors.
    validateInputs(onlyMessage: boolean = false): Array<string> {
        let messages = [];
        for (const field of this.fields) {
            let message = field.validateInput(false, onlyMessage);
            if (message != null) {
                messages.push(message);
            }
        }

        return messages;
    }

    // Get a mapping of each field's name to their value(s).
    // Note that Field.getValue() will be used to decide key/value pairs.
    getValues(): Record<string, any> {
        let result: Record<string, any> = {};
        for (const field of this.fields) {
            result = Object.assign(result, field.getValues());
        }

        return result;
    }

    // Set all the values for each field.
    // The values passed in should match the ones returned from getValues().
    // Missing values will not be updated.
    setValues(values: Record<string, any>) {
        for (const field of this.fields) {
            if (Object.hasOwn(values, field.getName())) {
                field.setValue(values[field.getName()]);
            }
        }
    }
}

enum FieldGroupingOutputStyle {
    // Use a single top-level key (the grouping's name),
    // and let the value be a dict with the member values keyed by the member names.
    Inner = 'inner',

    // Place the member key/values directly in the parent's dict.
    Outer = 'outer',

    // Place the member key/values directly in the parent's dict,
    // but prefix the key with the grouping's name followed by a dot.
    Append = 'append',
}

class FieldGroupingOptions extends FieldOptions {
    // How to represent the values for during getValues().
    outputStyle: FieldGroupingOutputStyle = FieldGroupingOutputStyle.Inner;

    // Allow this group to be collapsed.
    collapse: boolean = false;

    // If allowed to collapse, start collapsed.
    startCollapsed: boolean = false;
}

// A collection of fields that acts like it's own field.
// This is useful for grouping together a collection of related fields that may be collapsed together.
// Although this is a Field, many of the standard options (like `required`) will not apply,
// but instead those should be specified on the specific child/member fields.
// Groupings does not support validation functions on the parent fields (but children may still have validation functions).
class FieldGrouping extends Field {
    members: Array<Field> = [];

    constructor(members: Array<Field>, options: FieldGroupingOptions = new FieldGroupingOptions()) {
        options = Object.assign(new FieldGroupingOptions(), options);
        super(options, members);

        if (this.options.name == null) {
            throw new Error('FieldGrouping must have a name.');
        }

        // Need to initialize both here and in constructionSetup().
        this.members = members;

        ensureFieldNames(members, 'FieldSet');
    }

    constructionSetup(setupArgs: any) {
        super.constructionSetup(setupArgs);
        this.members = setupArgs as Array<Field>;
    }

    protected finalizeLabel(labelElement: HTMLElement): HTMLElement {
        labelElement = super.finalizeLabel(labelElement);

        let typedOptions = (this.options as FieldGroupingOptions);
        if (!typedOptions.collapse) {
            return labelElement;
        }

        // Add in a collapse/expand icons.

        let self = this;

        let collapseIcon = icons.getElement('collapse', undefined, ['icon-button', 'collapse-control']);
        collapseIcon.addEventListener('click', function(event) {
            let body = self.element.querySelector<HTMLElement>('.body') as HTMLInputElement;
            body.classList.add('collapse');
            collapseIcon.classList.add('hidden');
            expandIcon.classList.remove('hidden');
        });

        let expandIcon = icons.getElement('expand', undefined, ['icon-button', 'collapse-control']);
        expandIcon.addEventListener('click', function(event) {
            let body = self.element.querySelector<HTMLElement>('.body') as HTMLInputElement;
            body.classList.remove('collapse');
            expandIcon.classList.add('hidden');
            collapseIcon.classList.remove('hidden');
        });

        if (typedOptions.startCollapsed) {
            collapseIcon.classList.add('hidden');
        } else {
            expandIcon.classList.add('hidden');
        }

        labelElement.appendChild(collapseIcon);
        labelElement.appendChild(expandIcon);

        return labelElement;
    }

    setValue(value: any) {
        let typedOptions = (this.options as FieldGroupingOptions);

        // Note that the format from getValue() is used.
        let baseValues = value as Record<string, any>;

        for (const member of this.members) {
            if (Object.hasOwn(baseValues, member.getName())) {
                member.setValue(baseValues[member.getName()]);
            }
        }
    }

    getValues() {
        let typedOptions = (this.options as FieldGroupingOptions);

        let baseValues = {};
        for (const member of this.members) {
            baseValues = Object.assign(baseValues, member.getValues());
        }

        switch (typedOptions.outputStyle) {
            case (FieldGroupingOutputStyle.Inner):
                return {
                    [this.getName()]: baseValues,
                };
            case (FieldGroupingOutputStyle.Outer):
                return baseValues
            case (FieldGroupingOutputStyle.Append):
                let newValues: Record<string, any> = {};
                for (const [key, value] of Object.entries(baseValues)) {
                    newValues[`${this.getName()}.${key}`] = value;
                }
                return newValues;
            default:
                throw new Error(`Unknown values output style for FieldGrouping: '${typedOptions.outputStyle}'.`);
        }
    }

    getInnerNames() {
        return Object.keys(this.getValues());
    }

    protected createInnerElements(): Array<HTMLElement> {
        let typedOptions = (this.options as FieldGroupingOptions);

        let fieldsContainer = document.createElement('fieldset');
        for (const member of this.members) {
            fieldsContainer.appendChild(member.element);
        }

        let container = document.createElement('div');
        container.classList.add('body');
        container.replaceChildren(fieldsContainer);

        if (typedOptions.collapse) {
            container.classList.add('collapsible');
            if (typedOptions.startCollapsed) {
                container.classList.add('collapse');
            }
        }

        return [container];
    }

    protected getInnerValue(): any {
        let values: Record<string, any> = {};

        for (const member of this.members) {
            values[member.getName()] = member.getValue();
        }

        return values;
    }

    validateInput(ignoreExternalFunc: boolean = false, onlyMessage: boolean = false): string | undefined {
        let messages = [];

        for (const member of this.members) {
            let message = member.validateInput(ignoreExternalFunc, onlyMessage);
            if (message != null) {
                messages.push(`${member.getName()}: ${message}`);
            }
        }

        if (messages.length === 0) {
            return undefined;
        }

        return messages.join('; ');
    }

    protected validateInnerInput(onlyMessage: boolean): string | undefined {
        throw new Error("FieldGrouping should not use validateInnerInput(), use validateInput() instead.");
    }
}

// A base class for all "simple" inputs fields backed by an `input` tag.
abstract class SimpleInputField extends Field {
    // Get the tag used for input on this element.
    // This will usually be 'input', but gives an opportunity for children to override.
    // Despite the ability to change tag types, this class will still assume that a `HTMLInputElement` is produced.
    // It is up to any overriding children to make the proper adjustments.
    protected getInputTag(): string {
        return 'input';
    }

    protected createInnerElements(): Array<HTMLElement> {
        let element = document.createElement(this.getInputTag()) as HTMLInputElement;
        element.id = this.id;

        if (this.options.name != null) {
            element.setAttribute('name', this.options.name);
        }

        if (this.options.required) {
            element.required = true;
        }

        if (this.options.placeholder != null) {
            element.placeholder = this.options.placeholder;
        }

        if (this.options.defaultValue != null) {
            element.value = this.options.defaultValue;
        }

        // Mark the element as touched if it loses focus.
        element.addEventListener('blur', function(event) {
            element.classList.add('touched');
        });

        this.finalizeInput(element);

        return [element];
    }

    setValue(value: any) {
        this.getElement().value = value;
    }

    protected getElement(): HTMLInputElement {
        return (this.element.querySelector<HTMLInputElement>(this.getInputTag()) as HTMLInputElement);
    }

    protected getInnerValue(): any {
        return this.getElement().value;
    }

    protected validateInnerInput(onlyMessage: boolean): string | undefined {
        let inputElement = this.getElement();

        if (!inputElement.validity.valid) {
            return inputElement.validationMessage;
        }

        if (!inputElement.checkValidity()) {
            return inputElement.validationMessage;
        }

        return undefined;
    }

    // Finalize the input element before it is returned.
    // Children must set the input's type, can can set any other.
    protected abstract finalizeInput(element: HTMLInputElement): void;
}

class TextFieldOptions extends FieldOptions {
    minLength: number | undefined = undefined;
    maxLength: number | undefined = undefined;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/text
class TextField extends SimpleInputField {
    constructor(options: TextFieldOptions = new TextFieldOptions()) {
        options = Object.assign(new TextFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        element.type = 'text';

        let typedOptions = (this.options as TextFieldOptions);

        if (typedOptions.minLength != null) {
            element.minLength = typedOptions.minLength;
        }

        if (typedOptions.maxLength != null) {
            element.maxLength = typedOptions.maxLength;
        }
    }
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/email
class EmailField extends TextField {
    protected finalizeInput(element: HTMLInputElement) {
        super.finalizeInput(element);
        element.type = 'email';
    }

    // Emails cannot be empty strings.
    protected getInnerValue(): any {
        let value = super.getInnerValue();

        if (value == null) {
            return undefined;
        }

        if (value.length == 0) {
            return undefined;
        }

        return value;
    }
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/tel
// Browser validation and input are limited on non-mobile browsers, but this is important for accessibility.
class PhoneNumberField extends TextField {
    protected finalizeInput(element: HTMLInputElement) {
        super.finalizeInput(element);
        element.type = 'tel';
    }

    // Phone numbers cannot be empty strings.
    protected getInnerValue(): any {
        let value = super.getInnerValue();

        if (value == null) {
            return undefined;
        }

        if (value.length == 0) {
            return undefined;
        }

        return value;
    }
}

class SecretFieldOptions extends TextFieldOptions {
    // See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/password#allowing_autocomplete
    autocomplete: 'on' | 'off' | 'current-password' | 'new-password' | undefined = 'off';
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/password
class SecretField extends TextField {
    constructor(options: SecretFieldOptions = new SecretFieldOptions()) {
        options = Object.assign(new SecretFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        super.finalizeInput(element);
        element.type = 'password';

        let typedOptions = (this.options as SecretFieldOptions);

        if (typedOptions.autocomplete != null) {
            element.autocomplete = typedOptions.autocomplete;
        }
    }

    protected createInnerElements(): Array<HTMLElement> {
        let element = super.createInnerElements()[0] as HTMLInputElement;

        // Wrap the elements to put a show checkbox.

        let checkbox = document.createElement('input') as HTMLInputElement;
        checkbox.type = 'checkbox';
        checkbox.addEventListener('input', function(event) {
            if (checkbox.checked) {
                element.type = 'text';
            } else {
                element.type = 'password';
            }
        });

        let label = document.createElement('label');
        label.innerText = 'Show';

        let container = document.createElement('div');
        container.replaceChildren(element, label, checkbox);

        return [container];
    }
}

class TextAreaFieldOptions extends TextFieldOptions {
    rows: number | undefined = undefined;
    cols: number | undefined = undefined;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/textarea
class TextAreaField extends TextField {
    constructor(options: TextAreaFieldOptions = new TextAreaFieldOptions()) {
        options = Object.assign(new TextAreaFieldOptions(), options);
        super(options);
    }

    protected getInputTag(): string {
        return 'textarea';
    }

    protected finalizeInput(rawElement: HTMLInputElement) {
        let element: HTMLTextAreaElement = ((rawElement as unknown) as HTMLTextAreaElement);
        let typedOptions = (this.options as TextAreaFieldOptions);

        if (typedOptions.rows != null) {
            element.rows = typedOptions.rows;
        }

        if (typedOptions.cols != null) {
            element.cols = typedOptions.cols;
        }
    }
}

class NumericFieldOptions extends FieldOptions {
    min: number | undefined = undefined;
    max: number | undefined = undefined;
    step: number | undefined = undefined;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/number
class NumericField extends SimpleInputField {
    constructor(options: NumericFieldOptions = new NumericFieldOptions()) {
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        let typedOptions = (this.options as NumericFieldOptions);

        element.type = 'number';

        if (typedOptions.min != null) {
            element.min = typedOptions.min.toString();
        }

        if (typedOptions.max != null) {
            element.max = typedOptions.max.toString();
        }

        if (typedOptions.step != null) {
            element.step = typedOptions.step.toString();
        } else {
            element.step = 'any';
        }
    }

    protected getInnerValue(): any {
        let rawValue = super.getInnerValue();

        let value = parseFloat(rawValue);
        if (Number.isNaN(value)) {
            return undefined;
        }

        if (Number.isInteger(value)) {
            return parseInt(value.toString());
        }

        return value;
    }
}

// A numeric field that can only have integers.
class IntegerField extends NumericField {
    protected finalizeInput(element: HTMLInputElement) {
        super.finalizeInput(element);
        element.pattern = '\d*';
    }
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range
class SliderField extends NumericField {
    protected createInnerElements(): Array<HTMLElement> {
        let element = super.createInnerElements()[0] as HTMLInputElement;

        // Wrap the elements to put a value label on the slider.

        let label = document.createElement('span');
        label.innerText = element.value;

        element.addEventListener('input', function(event) {
            label.innerText = element.value;
        });

        let container = document.createElement('div');
        container.replaceChildren(element, label);

        return [container];
    }

    protected finalizeInput(element: HTMLInputElement) {
        super.finalizeInput(element);
        element.type = 'range';
    }
}

class DateFieldOptions extends FieldOptions {
    min: timestamp.Timestamp | undefined = undefined;
    max: timestamp.Timestamp | undefined = undefined;

    // Offset the timezone of the given value (which is always UTC in these specific cases) to the user's local timezone.
    localTimezone: boolean = true;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date
class DateField extends SimpleInputField {
    constructor(options: DateFieldOptions = new DateFieldOptions()) {
        options = Object.assign(new DateFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        let typedOptions = (this.options as DateFieldOptions);

        element.type = 'date';

        if (typedOptions.min != null) {
            element.min = timestamp.datestampToString(typedOptions.min);
        }

        if (typedOptions.max != null) {
            element.max = timestamp.datestampToString(typedOptions.max);
        }
    }

    setValue(value: any): void {
        super.setValue(timestamp.datestampToString(value, false, timestamp.DEFAULT_LOCALE, timestamp.getLocalTimezone()));
    }

    protected getInnerValue(): any {
        let typedOptions = (this.options as DateFieldOptions);
        return timestamp.parse(super.getInnerValue(), typedOptions.localTimezone);
    }
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/datetime-local
// Note that validation on min/max does not have good browser support.
class LocalDatetimeField extends SimpleInputField {
    constructor(options: DateFieldOptions = new DateFieldOptions()) {
        options = Object.assign(new DateFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        let typedOptions = (this.options as DateFieldOptions);

        element.type = 'datetime-local';

        if (typedOptions.min != null) {
            element.min = timestamp.datestampToString(typedOptions.min);
        }

        if (typedOptions.max != null) {
            element.max = timestamp.datestampToString(typedOptions.max);
        }
    }

    setValue(value: any): void {
        // The datetime-local input type wants a very specific format:
        // https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Date_and_time_formats#local_date_and_time_strings
        let textValue = timestamp.timestampToString(value, true, timestamp.DEFAULT_LOCALE, timestamp.getLocalTimezone()).replace(' ', 'T');

        super.setValue(textValue);
    }

    protected getInnerValue(): any {
        return timestamp.parse(super.getInnerValue(), true);
    }
}

class TimeFieldOptions extends FieldOptions {
    min: string | undefined = undefined;
    max: string | undefined = undefined;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/time
// A time of day.
// The browser controls the input type, but 24-hour ('hh:mm:ss') is always returned.
class TimeField extends SimpleInputField {
    constructor(options: TimeFieldOptions = new TimeFieldOptions()) {
        options = Object.assign(new TimeFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        let typedOptions = (this.options as TimeFieldOptions);

        element.type = 'time';

        if (typedOptions.min != null) {
            element.min = typedOptions.min;
        }

        if (typedOptions.max != null) {
            element.max = typedOptions.max;
        }

        element.step = 'any';
    }

    protected getInnerValue(): any {
        let value = super.getInnerValue();

        if (value == null) {
            return undefined;
        }

        if (value.length == 0) {
            return undefined;
        }

        // Add in seconds if it is not there.
        if (value.length == 5) {
            value += ':00';
        }

        return value;
    }
}

class ChoiceFieldOptions extends FieldOptions {
    // Mapping of label to value.
    choices: Record<string, any> = {};

    // An array of all default values for this choice field.
    // On construction a value held in `defaultValue` will be copied to here.
    defaultValues: Array<any> = [];
}

// A set of "choices" (e.g., dropdown, radio buttons, or checkboxes).
// Note that this class is more strict than normal HTML variants, because each choice has to have a unique label
// (but labels do not have to have unique values).
abstract class ChoiceField extends Field {
    constructor(rawOptions: ChoiceFieldOptions = new ChoiceFieldOptions()) {
        rawOptions = Object.assign(new ChoiceFieldOptions(), rawOptions);
        if (rawOptions.defaultValue !== undefined) {
            rawOptions.defaultValues.push(rawOptions.defaultValue);
        }

        super(rawOptions);

        let typedOptions = (this.options as ChoiceFieldOptions);

        let foundCount = 0;
        for (const [labelText, value] of Object.entries(typedOptions.choices)) {
            if (typedOptions.defaultValues.includes(value)) {
                foundCount++;
            }
        }

        if (typedOptions.defaultValues.length !== foundCount) {
            console.error(this);
            throw new Error(`Choice field has ${typedOptions.defaultValues.length} default values, but only ${foundCount} were seen in the choices.`);
        }
    }
}

class InputChoiceFieldOptions extends ChoiceFieldOptions {
    // Put the label for a choice/option before the input element.
    choiceLabelBefore: boolean = false;

    // Put the choices/options inline.
    inline: boolean = false;
}

// A ChoiceField that uses input tags as the basis of the choices (radio buttons and checkboxes).
abstract class InputChoiceField extends ChoiceField {
    constructor(options: InputChoiceFieldOptions = new InputChoiceFieldOptions()) {
        options = Object.assign(new InputChoiceFieldOptions(), options);
        super(options);
    }

    protected createInnerElements(): Array<HTMLElement> {
        let typedOptions = (this.options as InputChoiceFieldOptions);

        let element = document.createElement('div');
        element.id = this.id;
        element.classList.add(`edq-field-choices`);
        element.classList.add(`edq-field-choices-inputs`);
        element.classList.add(`edq-field-choices-${this.constructor.name.toLowerCase().replace(/field$/, '')}`);

        if (typedOptions.inline) {
            element.classList.add('inline');
        }

        for (const [labelText, value] of Object.entries(typedOptions.choices)) {
            let label = document.createElement('label');
            label.innerText = labelText;

            let choice = document.createElement('input') as HTMLInputElement;
            choice.type = this.getInputType();
            choice.value = value;
            choice.dataset.label = labelText;

            if (typedOptions.name != null) {
                choice.setAttribute('name', typedOptions.name);
            }

            if (typedOptions.defaultValues.includes(value)) {
                choice.checked = true;
            }

            let pair = document.createElement('div');

            if (typedOptions.choiceLabelBefore) {
                pair.appendChild(label);
                pair.appendChild(choice);
            } else {
                pair.appendChild(choice);
                pair.appendChild(label);
            }

            element.appendChild(pair);
        }

        // Mark the element as touched if it loses focus.
        element.addEventListener('focusout', function(event) {
            element.classList.add('touched');
        });

        return [element];
    }

    // Get all the checked choices.
    protected getChecked(): Record<string, any> {
        let typedOptions = (this.options as ChoiceFieldOptions);

        let checked: Record<string, any> = {};
        for (const choice of this.element.querySelectorAll<HTMLInputElement>(`input[type="${this.getInputType()}"]`)) {
            if (choice.checked) {
                // Fetch the value from the passed in typedOptions to preserve types.
                let label = (choice.dataset.label as string);
                checked[label] = typedOptions.choices[label];
            }
        }

        return checked;
    }

    protected validateInnerInput(onlyMessage: boolean): string | undefined {
        let hasSelection = false;
        for (const choice of this.element.querySelectorAll<HTMLInputElement>(`input[type="${this.getInputType()}"]`)) {
            if (choice.checked) {
                hasSelection = true;
            }
        }

        if (this.options.required && !hasSelection) {
            return 'Please make a selection.';
        }

        return undefined;
    }

    // Get the type for the input tag for this field.
    protected abstract getInputType(): string;
}

// A set of radio buttons.
class RadioField extends InputChoiceField {
    constructor(options: InputChoiceFieldOptions = new InputChoiceFieldOptions()) {
        options = Object.assign(new InputChoiceFieldOptions(), options);
        super(options);
    }

    protected getInputType(): string {
        return 'radio';
    }

    setValue(value: any): void {
        let typedOptions = (this.options as ChoiceFieldOptions);
        for (const choice of this.element.querySelectorAll<HTMLInputElement>(`input[type="radio"]`)) {
            choice.checked = (typedOptions.choices[choice.dataset.label as string] === value);
        }
    }

    protected getInnerValue(): any {
        for (const [key, value] of Object.entries(this.getChecked())) {
            return value;
        }

        return undefined;
    }
}

// A set of checkboxes.
class CheckboxField extends InputChoiceField {
    constructor(options: InputChoiceFieldOptions = new InputChoiceFieldOptions()) {
        options = Object.assign(new InputChoiceFieldOptions(), options);
        super(options);
    }

    protected getInputType(): string {
        return 'checkbox';
    }

    setValue(value: any): void {
        let typedValue = value as Record<string, any>;
        for (const choice of this.element.querySelectorAll<HTMLInputElement>(`input[type="checkbox"]`)) {
            choice.checked = (Object.hasOwn(typedValue, choice.dataset.label as string));
        }
    }

    protected getInnerValue(): any {
        return this.getChecked();
    }
}

class DropdownFieldOptions extends ChoiceFieldOptions {
    undefinedValue: string = '__edq_dropdown_undefined__';

    // Inlucde an option at the beginning that indicates no choice has been made.
    includeNoChoice: boolean = true;
    noChoiceLabel: string = '--- Select Choice ---';
}

// A dropdown menu.
// The value of `DropdownFieldOptions.undefinedValue` can be used to indicate a value that should be interpreted as no selection.
// When this value is encountered, an undefined will be returned from getValue().
// Because of the limitations of dropdown menus, a literal undefined cannot be used.
class DropdownField extends ChoiceField {
    constructor(options: DropdownFieldOptions = new DropdownFieldOptions()) {
        options = Object.assign(new DropdownFieldOptions(), options);
        super(options);
    }

    protected createInnerElements(): Array<HTMLElement> {
        let typedOptions = (this.options as DropdownFieldOptions);

        let selectElement = document.createElement('select');
        selectElement.id = this.id;
        selectElement.classList.add(`edq-field-choices`);
        selectElement.classList.add(`edq-field-choices-${this.constructor.name.toLowerCase().replace(/field$/, '')}`);

        if (typedOptions.name != null) {
            selectElement.setAttribute('name', typedOptions.name);
        }

        let allChoices = Object.entries(typedOptions.choices);
        if (typedOptions.includeNoChoice) {
            allChoices.unshift([typedOptions.noChoiceLabel, typedOptions.undefinedValue]);
        }

        for (const [labelText, value] of allChoices) {
            let choice = document.createElement('option') as HTMLOptionElement;
            choice.value = value;
            choice.textContent = labelText;
            choice.dataset.label = labelText;

            if (typedOptions.defaultValues.includes(value)) {
                choice.selected = true;
            }

            selectElement.appendChild(choice);
        }

        // Mark the element as touched if it loses focus.
        selectElement.addEventListener('focusout', function(event) {
            selectElement.classList.add('touched');
        });

        return [selectElement];
    }

    protected validateInnerInput(onlyMessage: boolean): string | undefined {
        // Note the hard check for undefined, as null is allowed.
        if (this.options.required && (this.getInnerValue() === undefined)) {
            return 'Please make a selection.';
        }

        return undefined;
    }

    setValue(value: any): void {
        let typedOptions = (this.options as ChoiceFieldOptions);

        let select = this.element.querySelector<HTMLSelectElement>('select') as HTMLSelectElement;
        select.selectedIndex = 0;

        for (let index = 0; index < select.options.length; index++) {
            if (value === typedOptions.choices[select.options[index].dataset.label as string]) {
                select.selectedIndex = index;
                break;
            }
        }
    }

    protected getInnerValue(): any {
        let typedOptions = (this.options as DropdownFieldOptions);

        let select = this.element.querySelector<HTMLSelectElement>('select') as HTMLSelectElement;

        let choice = select.options[select.selectedIndex]
        if (choice == null) {
            return undefined;
        }

        let value = typedOptions.choices[choice.dataset.label as string];
        if (value === typedOptions.undefinedValue) {
            return undefined;
        }

        return value;
    }
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file
class FileFieldOptions extends FieldOptions {
    // The allowed file types/mimes for this field.
    // See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file#accept
    allowedTypes: Array<string> | string | undefined = undefined;

    multiple: boolean = false;
}

// See: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/time
class FileField extends SimpleInputField {
    constructor(options: FileFieldOptions = new FileFieldOptions()) {
        options = Object.assign(new FileFieldOptions(), options);
        super(options);
    }

    protected finalizeInput(element: HTMLInputElement) {
        let typedOptions = (this.options as FileFieldOptions);

        element.type = 'file';

        if (typedOptions.allowedTypes != null) {
            let values = typedOptions.allowedTypes;
            if ((typeof(values)) === 'string') {
                values = [values];
            }

            element.accept = values.join(',');
        }

        if (typedOptions.multiple != null) {
            element.multiple = typedOptions.multiple;
        }
    }

    protected getInnerValue(): any {
        return this.getElement().files;
    }
}

// Ensure that all the fields have a name, and raise if they don't.
function ensureFieldNames(fields: Array<Field>, label: string) {
    let seenNames = new Set();

    for (const field of fields) {
        if (field.options.name == null) {
            console.error(field);
            throw new Error(`Fields being passed to a ${label} must have a name.`);
        }

        for (const name of field.getInnerNames()) {
            if (seenNames.has(name)) {
                console.error(field);
                throw new Error(`Fields being passed to a ${label} must have a unique name, name '${name}' already seen.`);
            }

            seenNames.add(name);
        }
    }
}

export {
    InputValidationFunction,
    InputExtractionFunc,
    InputCleaningFunc,
    FieldSetSubmitCallback,

    FieldOptions,
    Field,
    FieldSet,

    FieldGroupingOutputStyle,
    FieldGroupingOptions,
    FieldGrouping,

    SimpleInputField,

    TextFieldOptions,
    TextField,
    EmailField,
    PhoneNumberField,
    SecretFieldOptions,
    SecretField,
    TextAreaFieldOptions,
    TextAreaField,

    NumericFieldOptions,
    NumericField,
    IntegerField,
    SliderField,

    DateFieldOptions,
    DateField,
    LocalDatetimeField,

    TimeFieldOptions,
    TimeField,

    ChoiceFieldOptions,
    ChoiceField,
    InputChoiceFieldOptions,
    InputChoiceField,
    RadioField,
    CheckboxField,
    DropdownFieldOptions,
    DropdownField,

    FileFieldOptions,
    FileField,
}
