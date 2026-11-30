import React, { useState, useEffect } from "react";
import axios from "axios";

import Style from "./conquistaRecente.module.css";

export default function CompConquistaRescente() {
    const [dadosConquistas, setDadosConquistas] = useState([]);

    useEffect(() => {
        const carregarDadosConquistas = async () => {
            try {
                const response = await axios.get("/api/conquistas", {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                });
                const conquistasRecentes = response.data.filter(
                    (conquista) => conquista.conquistado).slice(0, 3);
                setDadosConquistas(conquistasRecentes);
            } catch (error) {
                console.error("Erro ao Carregar dados de Conquistas: ", error);
            }
        }
        carregarDadosConquistas();
    }, []);

    return (
        <div className={Style.divConquistas}>
            <div className={Style.tituloConquista}>
                <i className="fa-solid fa-trophy"></i>
                <h1>Conquistas Recentes</h1>
            </div>
            <div className={Style.listaConquistas}>
                {dadosConquistas.map((conquista) => (
                    <div className={Style.blocoConquista}
                        key={conquista.id_conquista}
                    >
                        <p>{conquista?.imagem || "X"}</p>
                        <div className={Style.infoConquista}>
                            <h1>{conquista.nome_conquista}</h1>
                            <p>{conquista.descricao}.</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}