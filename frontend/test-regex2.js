
let text = ' P r o d u c t o   c o n   F D E   e n   v a l o r a c i ó n   d u r a n t e   e s t a b i l i d a d   a   l a r g o   p l a z o ,   p o s i b l e   q u e j a   e n   e l   m e r c a d o .';
console.log('Original: ' + text);

// 1. If we see 3 spaces, maybe we should preserve them temporarily?
// Actually, let's fix the spaced-out letters BEFORE collapsing multiple spaces!
text = text.replace(/(?<=[a-zA-ZáéíóúÁÉÍÓÚñÑ]) (?=[a-zA-ZáéíóúÁÉÍÓÚñÑ])/g, (match, offset, full) => {
    // We only collapse if the surrounding context looks like kerning.
    return '';
});
console.log('After collapse: ' + text);

// Let's test a mixed string to see if it breaks normal text
let textMixed = 'El producto P r o d u c t o   c o n   F D E es malo';
textMixed = textMixed.replace(/(?<=[a-zA-ZáéíóúÁÉÍÓÚñÑ]) (?=[a-zA-ZáéíóúÁÉÍÓÚñÑ])/g, '');
console.log('Mixed collapse: ' + textMixed);

