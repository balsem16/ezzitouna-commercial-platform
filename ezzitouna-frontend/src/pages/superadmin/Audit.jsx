import { useEffect, useState } from "react";
import api from "../../api/axios";


function Audit() {


    const [logs, setLogs] = useState([]);

    const token = localStorage.getItem("token");


    // =========================
    // LOAD AUDIT LOGS
    // =========================

    const loadLogs = async () => {

        try {

            const res = await api.get(
                "/audit",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );


            setLogs(res.data);

        }
        catch (error) {

            console.log("Erreur récupération audit :", error);

        }

    };





    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadLogs(); }, 0);
        return () => clearTimeout(timer);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return (

        <div>

            <h1 className="mb-4">
                Audit Logs
            </h1>


            <table
                className="table table-bordered table-striped"
            >

                <thead>

                    <tr>

                        <th>ID</th>

                        <th>Action</th>

                        <th>Username</th>

                        <th>Email</th>

                        <th>Date</th>

                    </tr>

                </thead>


                <tbody>

                    {

                        logs.length === 0 ? (

                            <tr>

                                <td
                                    colSpan="5"
                                    className="text-center"
                                >

                                    Aucun audit log

                                </td>

                            </tr>

                        ) : (

                            logs.map(log => (

                                <tr key={log.id}>

                                    <td>
                                        {log.id}
                                    </td>

                                    <td>
                                        {log.action}
                                    </td>

                                    <td>
                                        {log.username}
                                    </td>

                                    <td>
                                        {log.email}
                                    </td>

                                    <td>
                                        {log.date
                                            ? new Date(log.date).toLocaleString()
                                            : ""
                                        }
                                    </td>

                                </tr>

                            ))

                        )

                    }

                </tbody>

            </table>

        </div>

    );

}


export default Audit;