import axios from "axios";

const api = axios.create({

    baseURL: "http://localhost:8081"

});


// ==============================
// REQUEST INTERCEPTOR
// ==============================

api.interceptors.request.use(

    (config) => {


        const token = localStorage.getItem("token");


        console.log("==============================");

        console.log(
            "REQUEST :",
            config.method?.toUpperCase(),
            config.url
        );


        if (token) {


            config.headers = config.headers || {};


            config.headers.Authorization =
                `Bearer ${token}`;


            console.log(
                "Authorization Header Added"
            );


        } else {


            console.log(
                "No Token Found"
            );


        }



        // JSON requests

        if (!(config.data instanceof FormData)) {


            config.headers["Content-Type"] =
                "application/json";


        }



        // Image upload

        if (config.data instanceof FormData) {


            delete config.headers["Content-Type"];


        }



        return config;


    },


    (error) => {


        console.error(
            "Request Error :",
            error
        );


        return Promise.reject(error);


    }

);



// ==============================
// RESPONSE INTERCEPTOR
// ==============================

api.interceptors.response.use(


    (response) => {


        console.log(

            "SUCCESS :",

            response.status,

            response.config.url

        );


        return response;


    },


    (error) => {


        if(error.response) {


            const status =
                error.response.status;


            const data =
                error.response.data;



            // ==========================
            // PRODUCT EXISTS IN ORDERS
            // ==========================

            if(status === 409) {


                // No console message here.
                // The error is handled by deleteProduct catch.


            }



            // ==========================
            // UNAUTHORIZED
            // ==========================

            else if(
                status === 401 ||
                status === 403
            ) {


                console.warn(
                    "Unauthorized request"
                );


            }



            // ==========================
            // OTHER ERRORS
            // ==========================

            else {


                console.error(
                    "ERROR URL :",
                    error.config?.url
                );


                console.error(
                    "STATUS :",
                    status
                );


                console.error(
                    "DATA :",
                    data
                );


            }



        } else {


            console.error(
                "Server not reachable"
            );


        }



        return Promise.reject(error);


    }

);



export default api;
