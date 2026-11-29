"""Gera a migration com o plano de contas a partir do TSV extraído do Power BI.

Uso:  python3 gerar_migration_contas.py contas_pbi_2026-11-29.tsv > ../migrations/<arquivo>.sql

O TSV veio da tabela MEGGS do "Mapa dos Indicadores" (linhas de subtotal removidas).
"""
import csv
import sys

METODOS = {
    "Receitas": "receitas",
    "Media2AnosAntes": "media_2_anos",
    "AnoAntesXInflacao": "ano_anterior_inflacao",
    "Folha": "folha",
    "PlanFixos": "plano_fixo",
    "Fixo_DivisaodeLucros": "divisao_lucros",
    "ProgrInvest": "programa_investimento",
    "ZERAR": "zerar",
    "": None,
}


def lit(valor):
    if valor is None:
        return "null"
    if isinstance(valor, bool):
        return "true" if valor else "false"
    return "'" + str(valor).replace("'", "''") + "'"


def main(caminho):
    with open(caminho, encoding="utf-8") as f:
        linhas = list(csv.DictReader(f, delimiter="\t"))

    categorias = sorted({l["categoria"] for l in linhas if l["categoria"] != "INATIVA"})
    print("-- Gerado por supabase/scripts/gerar_migration_contas.py a partir de", caminho)
    print("-- Não edite à mão: altere o TSV e gere de novo.\n")
    print("insert into planejamento.dre_categoria (nome) values")
    print(",\n".join(f"  ({lit(c)})" for c in categorias) + ";\n")

    print("insert into planejamento.conta")
    print("  (codigo_erp, descricao, nome_exibicao, grupo_codigo, categoria_id, metodo_projecao, fiscal_contabil, ativa)")
    print("values")
    valores = []
    for l in linhas:
        inativa = l["categoria"] == "INATIVA"
        categoria = "null" if inativa else f"(select id from planejamento.dre_categoria where nome = {lit(l['categoria'])})"
        metodo = METODOS[l["metodo"]]
        metodo_sql = "null" if metodo is None else f"{lit(metodo)}::planejamento.metodo_projecao"
        fc = {"SIM": True, "NAO": False}.get(l["fiscal_contabil"])
        valores.append(
            f"  ({lit(l['codigo_erp'])}, {lit(l['descricao'])}, {lit(l['nome_exibicao'])}, "
            f"{lit(l['grupo'])}, {categoria}, {metodo_sql}, {lit(fc)}, {lit(not inativa)})"
        )
    print(",\n".join(valores) + ";")


if __name__ == "__main__":
    main(sys.argv[1])
