import * as field from './field';
import * as timestamp from './timestamp';

describe("field - construction base", function() {
    // [[name, class, args, errorSubstring], ...]
    const testCases: Array<[string, any, Array<any>, string | undefined]> = [
        [
            'TextField - Base',
            field.TextField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'EmailField - Base',
            field.EmailField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'PhoneNumberField - Base',
            field.PhoneNumberField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'SecretField - Base',
            field.SecretField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'TextAreaField - Base',
            field.TextAreaField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'NumericField - Base',
            field.NumericField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'IntegerField - Base',
            field.IntegerField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'SliderField - Base',
            field.SliderField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'DateField - Base',
            field.DateField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'LocalDatetimeField - Base',
            field.LocalDatetimeField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'TimeField - Base',
            field.TimeField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'RadioField - Base',
            field.RadioField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'CheckboxField - Base',
            field.CheckboxField,
            [{name: 'name'}],
            undefined,
        ],
        [
            'CheckboxField - Error - Mismatch Defaults',
            field.CheckboxField,
            [{name: 'name', choices: {'a': 1, 'b': 2}, defaultValues: [9]}],
            'Choice field has 1 default values, but only 0 were seen in the choices.',
        ],

        [
            'DropdownField - Base',
            field.DropdownField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'FileField - Base',
            field.FileField,
            [{name: 'name'}],
            undefined,
        ],

        [
            'FieldGrouping - Empty',
            field.FieldGrouping,
            [
                [],
                {name: 'name'},
            ],
            undefined,
        ],
        [
            'FieldGrouping - Base',
            field.FieldGrouping,
            [
                [
                    new field.TextField({name: 'text'} as field.TextFieldOptions),
                    new field.EmailField({name: 'email'} as field.TextFieldOptions),
                ],
                {name: 'grouping'},
            ],
            undefined,
        ],
        [
            'FieldGrouping - Error - No Parent Name',
            field.FieldGrouping,
            [
                [],
                {},
            ],
            'FieldGrouping must have a name',
        ],
        [
            'FieldGrouping - Error - No Child Name',
            field.FieldGrouping,
            [
                [
                    new field.TextField({} as field.TextFieldOptions),
                    new field.EmailField({name: 'email'} as field.TextFieldOptions),
                ],
                {name: 'grouping'},
            ],
            'Fields being passed to a FieldSet must have a name',
        ],
        [
            'FieldGrouping - Error - Dup Child Name',
            field.FieldGrouping,
            [
                [
                    new field.TextField({name: 'same'} as field.TextFieldOptions),
                    new field.EmailField({name: 'same'} as field.TextFieldOptions),
                ],
                {name: 'grouping'},
            ],
            'Fields being passed to a FieldSet must have a unique name',
        ],
        [
            'FieldGrouping - Error - Dup Name From Grouping',
            field.FieldGrouping,
            [
                [
                    new field.FieldGrouping(
                        [
                            new field.TextField({name: 'same'} as field.TextFieldOptions),
                        ],
                        {name: 'inner-grouping', valuesStyle: field.FieldGroupingValuesStyle.Outer} as field.FieldGroupingOptions,
                    ),
                    new field.TextField({name: 'same'} as field.TextFieldOptions),
                    new field.EmailField({name: 'email'} as field.TextFieldOptions),
                ],
                {name: 'grouping'},
            ],
            'Fields being passed to a FieldSet must have a unique name',
        ],
    ];

    test.each(testCases)("'%s'", function(name, cls, args, errorSubstring) {
        if (errorSubstring != null) {
            expect(function() {
                new cls(...args);
            }).toThrow(errorSubstring);
        } else {
            expect(new cls(...args)).toBeDefined();
        }
    });
});

describe("field - validateInput() base", function() {
    let emptyFileInput = document.createElement('input');
    emptyFileInput.type = 'file';

    // [[name, field, value, expected getValue(), expected validation message], ...]
    const testCases: Array<[string, field.Field, any, any, string | undefined]> = [
        [
            'TextField - Base',
            new field.TextField(),
            'abc',
            'abc',
            undefined,
        ],

        [
            'EmailField - Base',
            new field.EmailField(),
            'abc@test.edulinq.org',
            'abc@test.edulinq.org',
            undefined,
        ],
        [
            'EmailField - Error - Not an Email',
            new field.EmailField(),
            'abc',
            'abc',
            'Constraints not satisfied',
        ],

        [
            'PhoneNumberField - Base',
            new field.PhoneNumberField(),
            '123-456-7890',
            '123-456-7890',
            undefined,
        ],
        [
            // The browser doesn't really enforce much validation on phone numbers.
            'PhoneNumberField - No Browser Validation',
            new field.PhoneNumberField(),
            'abc',
            'abc',
            undefined,
        ],

        [
            'SecretField - Base',
            new field.SecretField(),
            'abc',
            'abc',
            undefined,
        ],

        [
            'TextAreaField - Base',
            new field.TextAreaField(),
            'abc',
            'abc',
            undefined,
        ],

        [
            'NumericField - Base',
            new field.NumericField(),
            1.23,
            1.23,
            undefined,
        ],
        [
            'NumericField - Convert String to Number',
            new field.NumericField(),
            '1.23',
            1.23,
            undefined,
        ],
        [
            'NumericField - Error - String',
            new field.NumericField(),
            'abc',
            // The browser will just reject setting a non-numeric value.
            undefined,
            undefined,
        ],
        [
            'NumericField - Error - Too Low',
            new field.NumericField({min: 10} as field.NumericFieldOptions),
            1,
            1,
            'Constraints not satisfied',
        ],
        [
            'NumericField - Error - Too High',
            new field.NumericField({max: 10} as field.NumericFieldOptions),
            100,
            100,
            'Constraints not satisfied',
        ],
        [
            'NumericField - Error - Outside of Step',
            new field.NumericField({step: 10} as field.NumericFieldOptions),
            5,
            5,
            'Constraints not satisfied',
        ],

        [
            'IntegerField - Base',
            new field.IntegerField(),
            123,
            123,
            undefined,
        ],
        [
            'IntegerField - Convert String to Number',
            new field.IntegerField(),
            '123',
            123,
            undefined,
        ],
        [
            'IntegerField - Error - Non-Int',
            new field.IntegerField(),
            1.23,
            1.23,
            // This is a known issue in our testing infrastructure, and compatibility issue with browsers.
            // https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/number#pattern_validation
            undefined,
        ],
        [
            'IntegerField - Error - String',
            new field.IntegerField(),
            'abc',
            // The browser will just reject setting a non-numeric value.
            undefined,
            undefined,
        ],

        [
            'SliderField - Base',
            new field.SliderField(),
            1.23,
            1.23,
            undefined,
        ],
        [
            'SliderField - Convert String to Number',
            new field.SliderField(),
            '1.23',
            1.23,
            undefined,
        ],
        [
            'SliderField - Error - String',
            new field.SliderField(),
            'abc',
            // The browser will just reject setting a non-numeric value (and return the default value in this case).
            50,
            undefined,
        ],

        [
            'DateField - Base',
            new field.DateField(),
            timestamp.parse('2000-01-01', true),
            timestamp.parse('2000-01-01', true),
            undefined,
        ],
        [
            'DateField - Error - Too Early',
            new field.DateField({min: timestamp.parse('2000-01-01', true)} as field.DateFieldOptions),
            timestamp.parse('1999-01-01', true),
            timestamp.parse('1999-01-01', true),
            'Constraints not satisfied',
        ],
        [
            'DateField - Error - Too Late',
            new field.DateField({max: timestamp.parse('2000-01-01', true)} as field.DateFieldOptions),
            timestamp.parse('2001-01-01', true),
            timestamp.parse('2001-01-01', true),
            'Constraints not satisfied',
        ],

        [
            'LocalDatetimeField - Base',
            new field.LocalDatetimeField(),
            timestamp.parse('1970-01-01T05:00:00.000Z'),
            // Because of the specific format for this field, we don't have great control over changing the timezone for testing.
            // So, this value will get put in with a UTC value, and read as a local value.
            // To correct for this, we need to expect a value offset with the local timezone.
            (timestamp.parse('1970-01-01T05:00:00.000Z') as number) + ((new Date()).getTimezoneOffset() * 60 * 1000),
            undefined,
        ],

        [
            'TimeField - Seconds',
            new field.TimeField(),
            '13:14:15',
            '13:14:15',
            undefined,
        ],
        [
            'TimeField - Minutes',
            new field.TimeField(),
            '13:14',
            '13:14:00',
            undefined,
        ],
        [
            'TimeField - Error - Bad Hours',
            new field.TimeField(),
            '24:00',
            undefined,
            undefined,
        ],
        [
            'TimeField - Error - Bad Minutes',
            new field.TimeField(),
            '00:60:00',
            undefined,
            undefined,
        ],
        [
            'TimeField - Error - Bad Seconds',
            new field.TimeField(),
            '00:00:60',
            undefined,
            undefined,
        ],

        [
            'RadioField - Base',
            new field.RadioField({choices: {'a': 1, 'b': 2}} as unknown as field.InputChoiceFieldOptions),
            1,
            1,
            undefined,
        ],
        [
            'RadioField - Non-Choice Value',
            new field.RadioField({choices: {'a': 1, 'b': 2}} as unknown as field.InputChoiceFieldOptions),
            'ZZZ',
            undefined,
            undefined,
        ],

        [
            'CheckboxField - Base',
            new field.CheckboxField({choices: {'a': 1, 'b': 2}} as unknown as field.InputChoiceFieldOptions),
            {'a': 1},
            {'a': 1},
            undefined,
        ],
        [
            'CheckboxField - Non-Choice Value',
            new field.CheckboxField({choices: {'a': 1, 'b': 2}} as unknown as field.InputChoiceFieldOptions),
            {'ZZZ': 999},
            {},
            undefined,
        ],
        [
            'CheckboxField - Multiple',
            new field.CheckboxField({choices: {'a': 1, 'b': 2}} as unknown as field.InputChoiceFieldOptions),
            {'a': 1, 'b': 2},
            {'a': 1, 'b': 2},
            undefined,
        ],
        [
            'CheckboxField - Clear',
            new field.CheckboxField({choices: {'a': 1, 'b': 2}, defaultValue: 2} as unknown as field.InputChoiceFieldOptions),
            {},
            {},
            undefined,
        ],

        [
            'DropdownField - Base',
            new field.DropdownField({choices: {'a': 1, 'b': 2}} as unknown as field.DropdownFieldOptions),
            1,
            1,
            undefined,
        ],
        [
            'DropdownField - Non-Choice Value',
            new field.DropdownField({choices: {'a': 1, 'b': 2}} as unknown as field.DropdownFieldOptions),
            'ZZZ',
            undefined,
            undefined,
        ],

        [
            'FileField - Base',
            new field.FileField(),
            // The value of a file picker can only be changed by the browser (except for clearing it).
            '',
            emptyFileInput.files,
            undefined,
        ],

        [
            'FieldGrouping - Base',
            new field.FieldGrouping(
                [
                    new field.TextField({name: 'text'} as field.TextFieldOptions),
                ],
                {name: 'grouping'} as field.FieldGroupingOptions,
            ),
            {'text': 'abc'},
            {'text': 'abc'},
            undefined,
        ],
        [
            'FieldGrouping - Error - One Child',
            new field.FieldGrouping(
                [
                    new field.EmailField({name: 'email'} as field.TextFieldOptions),
                    new field.NumericField({name: 'number', min: 10} as field.NumericFieldOptions),
                ],
                {name: 'grouping'} as field.FieldGroupingOptions,
            ),
            {'email': 'abc', 'number': 10},
            {'email': 'abc', 'number': 10},
            'email: Constraints not satisfied',
        ],
        [
            'FieldGrouping - Error - Two Children',
            new field.FieldGrouping(
                [
                    new field.EmailField({name: 'email'} as field.TextFieldOptions),
                    new field.NumericField({name: 'number', min: 10} as field.NumericFieldOptions),
                ],
                {name: 'grouping'} as field.FieldGroupingOptions,
            ),
            {'email': 'abc', 'number': 1},
            {'email': 'abc', 'number': 1},
            'email: Constraints not satisfied; number: Constraints not satisfied',
        ],
    ];

    test.each(testCases)("'%s'", function(name, field, value, expectedValue, expectedMessage) {
        field.setValue(value);

        expect(field.getValue()).toStrictEqual(expectedValue);
        expect(field.validateInput(false, true)).toBe(expectedMessage);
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
