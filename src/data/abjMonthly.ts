import type { MonthlyConsolidation, MonthlyDetailC6 } from '../types/funnel';

export const ABJ_MONTHLY_CONSOLIDATIONS: MonthlyConsolidation[] = [
  {
    "officeId": "ABJ",
    "channel": "Discador",
    "yearMonth": "2026-10",
    "label": "Outubro 2026",
    "periodDescription": "Outubro 2026 · 15/10 a 30/10 · 7 dias com discagem",
    "daysWithDialing": 7,
    "lastCoveredDate": "2026-10-30",
    "base": 11455,
    "discagensTentativas": 17096,
    "discagensUnicos": 11455,
    "atendidasLigacoes": 1270,
    "atendidasUnicos": 1241,
    "completadasAcumulado": 1114,
    "completadasUnicos": 973,
    "cpcAcumulado": 123,
    "cpcUnicos": 117,
    "leadsAcumulado": 18,
    "leadsUnicos": 17,
    "contas": 0,
    "tempoAteAbrir": "—",
    "minutosCobrados": 1304,
    "caixaPostalMaquina": 2720,
    "atendeuNinguemPegou": 156,
    "ligacoesManuais": 0
  },
  {
    "officeId": "ABJ",
    "channel": "Discador",
    "yearMonth": "2026-11",
    "label": "Novembro 2026",
    "periodDescription": "Novembro 2026 · 03/11 a 27/11 · 18 dias com discagem",
    "daysWithDialing": 18,
    "lastCoveredDate": "2026-11-27",
    "base": 207940,
    "discagensTentativas": 1386198,
    "discagensUnicos": 207940,
    "atendidasLigacoes": 19353,
    "atendidasUnicos": 16855,
    "completadasAcumulado": 18560,
    "completadasUnicos": 14375,
    "cpcAcumulado": 4282,
    "cpcUnicos": 4004,
    "leadsAcumulado": 527,
    "leadsUnicos": 522,
    "contas": 58,
    "tempoAteAbrir": "D+0",
    "minutosCobrados": 14877,
    "caixaPostalMaquina": 0,
    "atendeuNinguemPegou": 793,
    "ligacoesManuais": 0
  }
];

export const ABJ_MONTHLY_DETAILS_C6: MonthlyDetailC6[] = [
  {
    "officeId": "ABJ",
    "channel": "Discador",
    "yearMonth": "2026-10",
    "totalTabulationsBase": 988,
    "tabulations": [
      {
        "name": "CPostal - Secretaria Eletrônica - Fax",
        "qty": 593,
        "pctTotal": 0.6002,
        "category": "improdutiva"
      },
      {
        "name": "Queda de Ligação",
        "qty": 138,
        "pctTotal": 0.13968,
        "category": "improdutiva"
      },
      {
        "name": "Sem Interesse",
        "qty": 75,
        "pctTotal": 0.07591,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Ligação Muda",
        "qty": 65,
        "pctTotal": 0.06579,
        "category": "improdutiva"
      },
      {
        "name": "Engano",
        "qty": 34,
        "pctTotal": 0.03441,
        "category": "improdutiva"
      },
      {
        "name": "Sem Tabulação",
        "qty": 25,
        "pctTotal": 0.0253,
        "category": "improdutiva"
      },
      {
        "name": "Lead Indicado",
        "qty": 18,
        "pctTotal": 0.01822,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Agendar Retorno",
        "qty": 11,
        "pctTotal": 0.01113,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Incluir lista de bloqueio",
        "qty": 8,
        "pctTotal": 0.0081,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Cliente atritado",
        "qty": 7,
        "pctTotal": 0.00709,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Não tem mais empresa",
        "qty": 5,
        "pctTotal": 0.00506,
        "category": "improdutiva"
      },
      {
        "name": "Retorno de Ligação",
        "qty": 3,
        "pctTotal": 0.00304,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Decisor Ausente",
        "qty": 2,
        "pctTotal": 0.00202,
        "category": "improdutiva"
      },
      {
        "name": "MEI",
        "qty": 2,
        "pctTotal": 0.00202,
        "category": "improdutiva"
      },
      {
        "name": "Já tem conta no C6",
        "qty": 1,
        "pctTotal": 0.00101,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Conta recusada em linha",
        "qty": 1,
        "pctTotal": 0.00101,
        "category": "improdutiva"
      }
    ],
    "consultants": [
      {
        "operator": "abj_francisco",
        "callsOrTransfers": 208,
        "cpc": 33,
        "leads": 5,
        "contas": 0
      },
      {
        "operator": "abj_morilane",
        "callsOrTransfers": 195,
        "cpc": 19,
        "leads": 5,
        "contas": 0
      },
      {
        "operator": "abj_vitoria",
        "callsOrTransfers": 267,
        "cpc": 40,
        "leads": 4,
        "contas": 0
      },
      {
        "operator": "abj_laryssa",
        "callsOrTransfers": 315,
        "cpc": 25,
        "leads": 3,
        "contas": 0
      },
      {
        "operator": "abj_damaris",
        "callsOrTransfers": 3,
        "cpc": 0,
        "leads": 0,
        "contas": 0
      }
    ]
  },
  {
    "officeId": "ABJ",
    "channel": "Discador",
    "yearMonth": "2026-11",
    "totalTabulationsBase": 16410,
    "tabulations": [
      {
        "name": "Queda de Ligação",
        "qty": 5517,
        "pctTotal": 0.3362,
        "category": "improdutiva"
      },
      {
        "name": "Sem Interesse",
        "qty": 2686,
        "pctTotal": 0.16368,
        "category": "CPC (produtiva)"
      },
      {
        "name": "CPostal - Secretaria Eletrônica - Fax",
        "qty": 2669,
        "pctTotal": 0.16264,
        "category": "improdutiva"
      },
      {
        "name": "Engano",
        "qty": 1815,
        "pctTotal": 0.1106,
        "category": "improdutiva"
      },
      {
        "name": "Ligação Muda",
        "qty": 1542,
        "pctTotal": 0.09397,
        "category": "improdutiva"
      },
      {
        "name": "Agendar Retorno",
        "qty": 469,
        "pctTotal": 0.02858,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Lead Indicado",
        "qty": 467,
        "pctTotal": 0.02846,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Incluir lista de bloqueio",
        "qty": 256,
        "pctTotal": 0.0156,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Decisor Ausente",
        "qty": 226,
        "pctTotal": 0.01377,
        "category": "improdutiva"
      },
      {
        "name": "Não tem mais empresa",
        "qty": 176,
        "pctTotal": 0.01073,
        "category": "improdutiva"
      },
      {
        "name": "Retorno de Ligação",
        "qty": 176,
        "pctTotal": 0.01073,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Sem Tabulação",
        "qty": 138,
        "pctTotal": 0.00841,
        "category": "improdutiva"
      },
      {
        "name": "Já tem conta no C6",
        "qty": 72,
        "pctTotal": 0.00439,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Cliente atritado",
        "qty": 62,
        "pctTotal": 0.00378,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Conta Aberta",
        "qty": 58,
        "pctTotal": 0.00353,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Envio de Proposta / WhatsApp",
        "qty": 34,
        "pctTotal": 0.00207,
        "category": "CPC (produtiva)"
      },
      {
        "name": "Falecido",
        "qty": 13,
        "pctTotal": 0.00079,
        "category": "improdutiva"
      },
      {
        "name": "MEI",
        "qty": 13,
        "pctTotal": 0.00079,
        "category": "improdutiva"
      },
      {
        "name": "Conta recusada anteriormente",
        "qty": 9,
        "pctTotal": 0.00055,
        "category": "improdutiva"
      },
      {
        "name": "Lead indicado por outro ECE",
        "qty": 6,
        "pctTotal": 0.00037,
        "category": "improdutiva"
      },
      {
        "name": "Conta recusada em linha",
        "qty": 4,
        "pctTotal": 0.00024,
        "category": "improdutiva"
      },
      {
        "name": "Conta enviada para análise",
        "qty": 2,
        "pctTotal": 0.00012,
        "category": "CPC (produtiva)"
      }
    ],
    "consultants": [
      {
        "operator": "abj_sandy",
        "callsOrTransfers": 1811,
        "cpc": 390,
        "leads": 81,
        "contas": 10
      },
      {
        "operator": "abj_francisco",
        "callsOrTransfers": 1190,
        "cpc": 367,
        "leads": 65,
        "contas": 8
      },
      {
        "operator": "abj_gabriel",
        "callsOrTransfers": 1751,
        "cpc": 380,
        "leads": 55,
        "contas": 7
      },
      {
        "operator": "abj_vitoria",
        "callsOrTransfers": 1090,
        "cpc": 299,
        "leads": 34,
        "contas": 7
      },
      {
        "operator": "abj_antonia",
        "callsOrTransfers": 463,
        "cpc": 136,
        "leads": 31,
        "contas": 7
      },
      {
        "operator": "abj_morilane",
        "callsOrTransfers": 562,
        "cpc": 161,
        "leads": 28,
        "contas": 4
      },
      {
        "operator": "abj_guilherme",
        "callsOrTransfers": 2319,
        "cpc": 548,
        "leads": 35,
        "contas": 3
      },
      {
        "operator": "abj_andreina",
        "callsOrTransfers": 699,
        "cpc": 201,
        "leads": 16,
        "contas": 3
      },
      {
        "operator": "abj_laryssa",
        "callsOrTransfers": 1694,
        "cpc": 419,
        "leads": 46,
        "contas": 2
      },
      {
        "operator": "abj_paula",
        "callsOrTransfers": 633,
        "cpc": 168,
        "leads": 27,
        "contas": 2
      },
      {
        "operator": "abj_francisca",
        "callsOrTransfers": 887,
        "cpc": 206,
        "leads": 26,
        "contas": 2
      },
      {
        "operator": "abj_agatha",
        "callsOrTransfers": 926,
        "cpc": 230,
        "leads": 11,
        "contas": 2
      },
      {
        "operator": "abj_bruno",
        "callsOrTransfers": 789,
        "cpc": 214,
        "leads": 34,
        "contas": 0
      },
      {
        "operator": "abj_livia",
        "callsOrTransfers": 552,
        "cpc": 148,
        "leads": 15,
        "contas": 0
      },
      {
        "operator": "abj_joao",
        "callsOrTransfers": 441,
        "cpc": 140,
        "leads": 11,
        "contas": 0
      },
      {
        "operator": "abj_vanessa",
        "callsOrTransfers": 601,
        "cpc": 190,
        "leads": 8,
        "contas": 0
      },
      {
        "operator": "abj_damaris",
        "callsOrTransfers": 2,
        "cpc": 1,
        "leads": 0,
        "contas": 0
      }
    ]
  }
];
