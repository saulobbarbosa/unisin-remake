import React, { useState, useEffect } from "react";
import axios from "axios";

import Style from "./conquistas.module.css";

export default function TelaConquistas() {
    const [conquistas, setConquistas] = useState([]);

    useEffect(() => {
        const carregarConquistas = async () => {
            try {
                const response = await axios.get("/api/conquistas", {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                });
                setConquistas(response.data);
            } catch (error) {
                console.error("Erro ao carregar conquistas", error);
            }
        };
        carregarConquistas();
    }, []);

    return (
        <div className={Style.containerConquistas}>
            <div className={Style.conteudoConquistas}>
                <header className={Style.cabecalho}>
                    <div className={Style.tituloCabecalho}>
                        <i className="fa-solid fa-trophy"></i>
                        <h1>Suas conquistas</h1>
                    </div>
                    <p>Todas as conquistas de todas as matérias.</p>
                </header>
                <div className={Style.listaConquistas}>
                    {conquistas.map((conquista) => {
                        const concluida = conquista.conquistado;
                        return (
                            <div className={Style.cardConquista} key={conquista.id_conquista}>
                                <div className={`${Style.iconeConquista} ${!concluida ? Style.bloqueada : ""}`}>
                                    <span>{conquista?.imagem || "X"}</span>
                                </div>
                                <div className={`${Style.infoConquista} ${!concluida ? Style.bloqueada : ""}`}>
                                    <h3>{conquista.nome_conquista}</h3>
                                    <p>{conquista.descricao}</p>
                                    <p>
                                        Progresso: {conquista.valor_atual} / {conquista.valor_requisito}
                                    </p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    );
}
