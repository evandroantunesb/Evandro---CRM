import { describe, expect, it } from "vitest";
import {
  dataPorExtenso,
  dataValida,
  diaEmSaoPaulo,
  horaEmSaoPaulo,
  horaMais,
  intervaloDaVisao,
  limitesIso,
  somarDias,
} from "@/lib/calendario-tarefas";

describe("intervaloDaVisao", () => {
  it("Mês: semanas inteiras de domingo a sábado, com os dias vizinhos (dezembro/2026 começa numa terça)", () => {
    const i = intervaloDaVisao("mes", "2026-12-15");
    expect(i.inicio).toBe("2026-11-29");
    expect(i.fim).toBe("2027-01-02");
    expect(i.dias).toHaveLength(35);
    expect(i.titulo).toBe("Dezembro 2026");
    expect(i.anterior).toBe("2026-11-01");
    expect(i.proximo).toBe("2027-01-01");
  });

  it("Mês que começa no domingo e tem 6 semanas", () => {
    const i = intervaloDaVisao("mes", "2026-08-10");
    expect(i.inicio).toBe("2026-07-26");
    expect(i.fim).toBe("2026-09-05");
    expect(i.dias).toHaveLength(42);
  });

  it("Semana: domingo a sábado; atravessando o mês, o título diz os dois meses", () => {
    expect(intervaloDaVisao("semana", "2026-12-16")).toMatchObject({
      inicio: "2026-12-13",
      fim: "2026-12-19",
      titulo: "13 a 19 de dezembro",
      anterior: "2026-12-06",
      proximo: "2026-12-20",
    });
    expect(intervaloDaVisao("semana", "2026-12-01").titulo).toBe("29 de novembro a 5 de dezembro");
  });

  it("Agenda: 14 dias a partir da data", () => {
    const i = intervaloDaVisao("agenda", "2026-12-15");
    expect(i.inicio).toBe("2026-12-15");
    expect(i.fim).toBe("2026-12-28");
    expect(i.dias).toHaveLength(14);
    expect(i.proximo).toBe("2026-12-29");
  });
});

describe("datas e horas em Brasília", () => {
  it("limites do intervalo em instantes UTC (-03:00)", () => {
    expect(limitesIso({ inicio: "2026-12-13", fim: "2026-12-19" })).toEqual({
      desde: "2026-12-13T03:00:00.000Z",
      ate: "2026-12-20T03:00:00.000Z",
    });
  });

  it("dia e hora de um instante: 01:30 UTC ainda é o dia anterior em Brasília", () => {
    expect(diaEmSaoPaulo("2026-12-16T01:30:00Z")).toBe("2026-12-15");
    expect(horaEmSaoPaulo("2026-12-16T01:30:00Z")).toBe("22:30");
  });

  it("horaMais soma a duração e dá a volta na meia-noite", () => {
    expect(horaMais("14:30", 30)).toBe("15:00");
    expect(horaMais("23:30", 90)).toBe("01:00");
  });

  it("somarDias atravessa mês e ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("dataValida recusa formato e data inexistente", () => {
    expect(dataValida("2026-12-15")).toBe(true);
    expect(dataValida("2026-02-30")).toBe(false);
    expect(dataValida("15/12/2026")).toBe(false);
    expect(dataValida(undefined)).toBe(false);
  });

  it("data por extenso", () => {
    expect(dataPorExtenso("2026-12-16")).toBe("Quarta-feira, 16 de dezembro de 2026");
  });
});
