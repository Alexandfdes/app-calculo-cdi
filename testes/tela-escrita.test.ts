import { describe, expect, it } from 'vitest';
import { formulaHTML } from '../src/tela/formula';
import { curto } from '../src/tela/grafico';
import { div, func, lerExpressao, mul, neg, num, paraLeitura, paraTexto, pot, soma, sub, variavel } from '../src/motor/expressao';
import type { Expr } from '../src/motor/expressao';

/** O HTML lido como texto: ^{…} para expoente e [a]/[b] para fração empilhada. */
const texto = (h: string): string =>
  h
    .replace(/<sup>/g, '^{')
    .replace(/<\/sup>/g, '}')
    .replace(/<span class="frac-num">/g, '[')
    .replace(/<span class="frac-den">/g, ']/[')
    .replace(/<span class="esp"><\/span>/g, ' ')
    .replace(/<[^>]+>/g, '');

const x = variavel('x');

describe('Escrita das expressões como na matemática', () => {
  const casos: [string, Expr, string, string][] = [
    ['a + (−b) vira a − b', soma(x, neg(func('ln', x))), 'x−ln x', 'x − ln x'],
    ['a + (−2) vira a − 2', soma(x, num(-2)), 'x−2', 'x − 2'],
    ['a − (−2) guarda os parênteses', sub(x, num(-2)), 'x−(−2)', 'x − (−2)'],
    ['−(−x) guarda os parênteses', neg(neg(x)), '−(−x)', '−(−x)'],
    ['(sen x)^(1/2) com parênteses', pot(func('sen', x), div(num(1), num(2))), '(sen x)^{1/2}', '(sen x)^(1/2)'],
    ['sen² x como nos slides', pot(func('sen', x), num(2)), 'sen^{2} x', 'sen² x'],
    ['sen(x)·x não vira sen(x·x)', mul(func('sen', x), x), 'sen(x)·x', 'sen(x)·x'],
    ['x² sen x continua sem parênteses', mul(pot(x, num(2)), func('sen', x)), 'x^{2} sen x', 'x² sen x'],
    ['(x + 1)(x − 1) sem ponto', mul(soma(x, num(1)), sub(x, num(1))), '(x+1)(x−1)', '(x + 1)(x − 1)'],
    ['x(x + 1) sem ponto', mul(x, soma(x, num(1))), 'x(x+1)', 'x(x + 1)'],
    ['a + (b − c) com b negativo', soma(x, sub(neg(func('ln', x)), x)), 'x−ln x−x', 'x − ln x − x'],
  ];
  it.each(casos)('%s', (_, e, html, leitura) => {
    expect(texto(formulaHTML(e))).toBe(html);
    expect(paraLeitura(e)).toBe(leitura);
  });

  it('na leitura em linha, a função antes da barra leva parênteses', () => {
    expect(paraLeitura(div(mul(pot(x, num(2)), func('ln', x)), num(2)))).toBe('x² ln(x)/2');
    expect(paraLeitura(div(neg(func('cos', x)), pot(func('sen', x), num(2))))).toBe('−cos(x)/sen² x');
  });

  it('o texto para o leitor volta para a mesma expressão', () => {
    for (const e of [soma(x, neg(func('ln', x))), sub(x, num(-2)), neg(neg(x)), pot(func('sen', x), div(num(1), num(2)))]) {
      const lido = lerExpressao(paraTexto(e));
      for (const t of [0.4, 1.3, 2.2]) {
        const v = (q: Expr): number => Function('x', `return ${paraTexto(q).replace(/sen/g, 'Math.sin').replace(/ln/g, 'Math.log').replace(/\^/g, '**')}`)(t) as number;
        expect(v(lido)).toBeCloseTo(v(e), 12);
      }
    }
  });
});

describe('coeficiente negativo e números quase zero', () => {
  it('−2x sem ponto, como 2x', () => {
    const t = formulaHTML(lerExpressao('-2*x^2 + 24*x - 2')).replace(/<[^>]+>/g, '');
    expect(t).not.toContain('·');
  });
  it('resto de arredondamento aparece como 0', () => {
    expect(curto(-7.15e-16)).toBe('0');
    expect(curto(0.0005)).toBe('5.00e−4');
  });
});
