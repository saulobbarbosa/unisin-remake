import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";

import Style from "./atividade.module.css";

const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

export default function TelaAtividade() {
    const navigate = useNavigate();
    const location = useLocation();
    const dadosState = location?.state || {};
    const idAtividade = dadosState.idAtividade;
    const { materia } = useParams();
    const [pergunta, setPergunta] = useState(null);
    const [selecionada, setSelecionada] = useState(null);
    const [resultado, setResultado] = useState(null);
    const [erro, setErro] = useState(null);
    const [enviando, setEnviando] = useState(false);

    const carregarAtividade = useCallback(async () => {
        try {
            setErro(null);
            const response = await axios.get(`/api/atividades/${idAtividade}`, { headers: headers() });
            setPergunta(response.data);
        } catch (error) {
            console.error("Erro ao carregar atividade", error);
            setErro(
                error.response?.data?.erro
                || error.message
                || "Erro ao carregar atividade. Tente novamente."
            );
        }
    }, [idAtividade]);

    useEffect(() => {
        if (idAtividade) {
            carregarAtividade();
        } else {
            setErro("Atividade não selecionada. Volte à trilha e escolha uma atividade.");
        }
    }, [idAtividade, carregarAtividade]);

    const confirmar = async () => {
        if (enviando) {
            return;
        }
        setEnviando(true);
        try {
            setErro(null);
            const response = await axios.post(`/api/atividades/${idAtividade}/responder`, {
                id_resposta: selecionada
            }, { headers: headers() });
            setResultado(response.data);
        } catch (error) {
            console.error("Erro ao responder atividade", error);
            setErro(
                error.response?.data?.erro
                || "Erro ao responder atividade. Tente novamente."
            );
        } finally {
            setEnviando(false);
        }
    };

    const alternativas = [...(pergunta?.alternativas || [])]
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    const respondida = resultado !== null;
    const acertou = resultado?.correta === true;
    const conquistas = resultado?.conquistas || [];

    return (
        <div className={Style.containerAtividade}>
            {/* Botão para o User voltar para Trilha */}
            <button className={Style.btnVoltar} onClick={() => { navigate(-1) }}>
                <i className="fa-solid fa-arrow-left"></i>
                <p>Voltar à trilha</p>
            </button>
            <div className={Style.banner}
                style={{ background: dadosState.background }}
            >
                <h1>{decodeURIComponent(materia)}</h1>
            </div>
            {erro && <p>{erro}</p>}
            <div className={Style.containerResponder}>
                <h1>{pergunta?.pergunta}</h1>
                <div className={Style.divRespostas}>
                    {alternativas.map((alternativa, index) => {
                        const ehSelecionada = selecionada === alternativa.id_resposta;
                        return (
                            <button type="button" key={alternativa.id_resposta}
                                disabled={respondida}
                                className={`
                                    ${Style.resposta}
                                    ${ehSelecionada ? Style.respostaAtiva : ""}
                                    ${respondida && ehSelecionada && acertou ? Style.respostaCorreta : ""}
                                    ${respondida && ehSelecionada && !acertou ? Style.respostaErrada : ""}
                                    ${respondida && !ehSelecionada ? Style.respostaOpaca : ""}
                                `}
                                onClick={() => setSelecionada(alternativa.id_resposta)}
                            >
                                <p>{String.fromCharCode(65 + index)}</p>
                                <h1>{alternativa.resposta}</h1>
                            </button>
                        );
                    })}
                </div>
                <button
                    disabled={selecionada === null || respondida || enviando}
                    className={Style.btnConfirmar}
                    onClick={confirmar}
                >
                    <p>{enviando ? "Enviando…" : (respondida ? "Resposta Confirmada" : "Confirmar resposta")}</p>
                </button>
                {resultado && (
                    <div>
                        <p>Moedas: {resultado.moedas} (recompensa {resultado.recompensa}/penalidade {resultado.penalidade})</p>
                        {conquistas.length > 0 && (
                            <div>
                                <h1>Conquistas</h1>
                                {conquistas.map((conquista, index) => (
                                    <p key={index}>
                                        {typeof conquista === "string"
                                            ? conquista
                                            : conquista.nome_conquista || conquista.nome}
                                    </p>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
