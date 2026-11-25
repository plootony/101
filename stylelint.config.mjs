// Проверка стилей: цвета только через токены (docs/STYLE-GUIDE.md, «Цвета»).
// Запуск: yarn lint:styles
const noLiteralColors = {
  'color-no-hex': true,
  'color-named': 'never',
  // rgb(255 255 255) и rgba(…) с числами — тоже «голый» цвет; rgb(var(--x-rgb) / .5) разрешён.
  'declaration-property-value-disallowed-list': { '/.*/': ['/\\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(\\s*[\\d.]/'] },
  'function-disallowed-list': ['color-mix', 'darken', 'lighten', 'mix', 'rgba', 'hsl', 'hsla'],
};

export default {
  rules: noLiteralColors,
  overrides: [
    { files: ['**/*.vue'], customSyntax: 'postcss-html' },
    { files: ['**/*.scss'], customSyntax: 'postcss-scss' },
    // Единственное место, где цвета записаны значениями.
    {
      files: ['src/styles/base/_tokens.scss'],
      rules: { 'color-no-hex': null, 'declaration-property-value-disallowed-list': null, 'function-disallowed-list': null },
    },
  ],
};
