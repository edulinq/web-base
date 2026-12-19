import * as field from './field';

describe("field - construction base", function() {
    // [[name, class, options, errorSubstring], ...]
    const testCases: Array<[string, any, field.FieldOptions, string | undefined]> = [
        [
            'TextField - Base',
            field.TextField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'EmailField - Base',
            field.EmailField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'PhoneNumberField - Base',
            field.PhoneNumberField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'SecretField - Base',
            field.SecretField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'TextAreaField - Base',
            field.TextAreaField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'NumericField - Base',
            field.NumericField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'IntegerField - Base',
            field.IntegerField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'SliderField - Base',
            field.SliderField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'DateField - Base',
            field.DateField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'LocalDatetimeField - Base',
            field.LocalDatetimeField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'TimeField - Base',
            field.TimeField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'RadioField - Base',
            field.RadioField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'CheckboxField - Base',
            field.CheckboxField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'DropdownField - Base',
            field.DropdownField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],
        [
            'FileField - Base',
            field.FileField,
            {name: 'name'} as field.FieldOptions,
            undefined,
        ],

        [
            'CheckboxField - Error - Mismatch Defaults',
            field.CheckboxField,
            ({name: 'name', choices: {'a': 1, 'b': 2}, defaultValues: [9]} as unknown) as field.ChoiceFieldOptions,
            'Choice field has 1 default values, but only 0 were seen in the choices.',
        ],
    ];

    test.each(testCases)("'%s'", function(name, cls, options, errorSubstring) {
        if (errorSubstring != null) {
            expect(function() {
                new cls(options);
            }).toThrow(errorSubstring);
        } else {
            expect(new cls(options)).toBeDefined();
        }
    });
});

describe("field - getValues() base", function() {
    // [[name, field, expected], ...]
    const testCases: Array<[string, field.Field, Record<string, any>]> = [
        [
            'Empty Name',
            new field.TextField({defaultValue: 'abc'} as field.TextFieldOptions),
            {},
        ],

        [
            'TextField - Base',
            new field.TextField({name: 'text', defaultValue: 'abc'} as field.TextFieldOptions),
            {'text': 'abc'},
        ],
    ];

    test.each(testCases)("'%s'", function(name, field, expected) {
        expect(field.getValues()).toStrictEqual(expected);
    });
});
