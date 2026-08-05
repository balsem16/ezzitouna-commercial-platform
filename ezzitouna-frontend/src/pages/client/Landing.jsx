import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";


function Landing() {


    const navigate = useNavigate();


    const [products, setProducts] = useState([]);

    const [categories, setCategories] = useState([]);

    const [promotions, setPromotions] = useState([]);


    const [customization, setCustomization] = useState({

        banner: "",

        primaryColor: "#198754"

    });







    // =====================================================
    // LOAD DATA
    // =====================================================


    useEffect(() => {


        loadProducts();

        loadCategories();

        loadPromotions();

        loadCustomization();


    }, []);





    // =====================================================
    // PRODUCTS
    // =====================================================


    const loadProducts = async () => {


        try {


            const response = await api.get("/products");


            setProducts(
                response.data.slice(0, 3)
            );


        } catch(error) {


            console.log(error);


        }


    };






    // =====================================================
    // CATEGORIES
    // =====================================================


    const loadCategories = async () => {


        try {


            const response =
                await api.get("/categories");


            setCategories(response.data);


        } catch(error) {


            console.log(error);


        }


    };







    // =====================================================
    // PROMOTIONS
    // =====================================================


    const loadPromotions = async () => {


        try {


            const response =
                await api.get("/products/promotions");


            setPromotions(
                response.data.slice(0,3)
            );


        } catch(error) {


            console.log(error);


        }


    };







    // =====================================================
    // CUSTOMIZATION ADMIN
    // =====================================================


    const loadCustomization = async () => {


        try {


            const response =
                await api.get("/customization/public");



            if(response.data) {


                setCustomization(response.data);


            }



        } catch(error) {


            console.log(error);


        } finally {


            setLoading(false);

        }


    };







    // =====================================================
    // IMAGE URL
    // =====================================================


    const getImageUrl = (image) => {


        if(!image) {


            return "/images/product-placeholder.jpg";


        }


        return `${api.defaults.baseURL}/products/images/${image}`;


    };






    return (


        <div className="landing-page">





            {/* =====================================================
                HERO SECTION
            ===================================================== */}



            <section

                className="text-white text-center"

                style={{


                    backgroundColor:
                        customization.primaryColor || "#198754",


                    backgroundImage:
                        customization.banner

                        ?

                        `url(${api.defaults.baseURL}/customization/images/${customization.banner})`

                        :

                        "none",


                    backgroundSize:"cover",


                    backgroundPosition:"center",


                    minHeight:"520px",


                    display:"flex",


                    alignItems:"center",


                    justifyContent:"center",


                    position:"relative"


                }}


            >




                {/* OVERLAY */}



                {customization.banner && (


                    <div

                        style={{


                            position:"absolute",

                            inset:0,

                            background:
                            "rgba(0,0,0,0.45)"


                        }}


                    />


                )}






                <div

                    style={{


                        position:"relative",

                        zIndex:2,

                        maxWidth:"850px"


                    }}


                >





                    <p

                    style={{

                        letterSpacing:"4px",

                        fontWeight:"700"

                    }}

                    >

                        EZZITOUNA COMMERCIAL

                    </p>





                    <h1

                    className="display-4 fw-bold"

                    >

                        Votre partenaire
                        commercial de confiance

                    </h1>






                    <p

                    className="lead mt-4"

                    >

                        Découvrez nos produits de qualité,
                        nos offres exceptionnelles et nos
                        solutions adaptées aux professionnels
                        et particuliers.

                    </p>







                    <div className="mt-4">



                        <button

                            className="btn btn-light btn-lg me-3"

                            onClick={() =>
                                navigate("/collection")
                            }


                        >

                            Découvrir nos produits

                        </button>






                        <button

                            className="btn btn-outline-light btn-lg"

                            onClick={() =>
                                navigate("/offers")
                            }


                        >

                            Nos offres

                        </button>




                    </div>






                </div>





            </section>








            {/* =====================================================
                STATISTICS
            ===================================================== */}



            <section className="container py-5">



                <div className="row text-center">





                    <div className="col-md-3 mb-4">


                        <h2 className="text-success fw-bold">

                            +10

                        </h2>


                        <p>

                            Années d'expérience

                        </p>


                    </div>






                    <div className="col-md-3 mb-4">


                        <h2 className="text-success fw-bold">

                            +500

                        </h2>


                        <p>

                            Produits disponibles

                        </p>


                    </div>






                    <div className="col-md-3 mb-4">


                        <h2 className="text-success fw-bold">

                            +2000

                        </h2>


                        <p>

                            Clients satisfaits

                        </p>


                    </div>






                    <div className="col-md-3 mb-4">


                        <h2 className="text-success fw-bold">

                            24/7

                        </h2>


                        <p>

                            Service client

                        </p>


                    </div>




                </div>




            </section>









            {/* =====================================================
                ABOUT SECTION
            ===================================================== */}



            <section className="container py-5">



                <div className="row justify-content-center text-center">





                    <div className="col-md-8">


                        <h6 className="text-success">

                            QUI SOMMES-NOUS ?

                        </h6>





                        <h2 className="fw-bold">

                            Ezzitouna Commercial

                        </h2>






                        <p className="mt-3">

                            Ezzitouna Commercial est une entreprise
                            spécialisée dans l'importation,
                            l'exportation et la distribution
                            de produits de qualité.

                        </p>






                        <p>

                            Notre objectif est de proposer
                            des produits fiables avec un service
                            professionnel répondant aux besoins
                            de nos clients en Tunisie et à
                            l'international.

                        </p>





                        <button

                            className="btn btn-success mt-3"

                            onClick={() =>
                                navigate("/collection")
                            }


                        >

                            Voir nos produits

                        </button>




                    </div>







                </div>




            </section>
                        {/* =====================================================
                CATEGORIES SECTION
            ===================================================== */}


            <section className="container py-5">


                <div className="text-center mb-5">


                    <p className="text-success fw-bold">
                        NOS CATÉGORIES
                    </p>


                    <h2 className="fw-bold">
                        Découvrez nos domaines
                    </h2>


                    <p className="text-muted">
                        Une large gamme de produits adaptés
                        à vos besoins.
                    </p>


                </div>





                <div className="row g-4">



                    {categories.map((category) => (



                        <div
                            className="col-md-4"
                            key={category.id}
                        >


                            <div
                                className="card shadow h-100 text-center p-4"
                                style={{
                                    cursor:"pointer"
                                }}

                                onClick={() =>
                                    navigate(
                                        `/collection?category=${category.id}`
                                    )
                                }

                            >



                                <div
                                    className="mb-3"
                                    style={{
                                        fontSize:"45px"
                                    }}
                                >
                                    📦
                                </div>




                                <h4>

                                    {category.name}

                                </h4>




                                <p className="text-muted">

                                    Découvrez nos produits
                                    de cette catégorie.

                                </p>



                            </div>


                        </div>



                    ))}



                </div>



            </section>









            {/* =====================================================
                POPULAR PRODUCTS
            ===================================================== */}



            <section className="bg-light py-5">


                <div className="container">



                    <div className="text-center mb-5">


                        <p className="text-success fw-bold">

                            NOS PRODUITS

                        </p>


                        <h2 className="fw-bold">

                            Produits populaires

                        </h2>


                    </div>






                    <div className="row g-4">



                        {products.map((product)=>(



                            <div

                                className="col-md-4"

                                key={product.id}

                            >




                                <div className="card shadow h-100">





                                    <img

                                        src={
                                            getImageUrl(
                                                product.image
                                            )
                                        }

                                        className="card-img-top"

                                        alt={product.name}

                                        style={{
                                            height:"260px",
                                            objectFit:"contain"
                                        }}

                                    />







                                    <div className="card-body">



                                        <h5>

                                            {product.name}

                                        </h5>





                                        <p className="text-muted">

                                            {
                                                product.description
                                            }

                                        </p>





                                        <h5 className="text-success">

                                            {
                                                Number(
                                                    product.price
                                                ).toFixed(3)
                                            }

                                            {" "}DT

                                        </h5>







                                        <button

                                            className="btn btn-success"

                                            onClick={() =>
                                                navigate(
                                                    `/product/${product.id}`
                                                )
                                            }


                                        >

                                            Voir détails

                                        </button>





                                    </div>





                                </div>





                            </div>



                        ))}



                    </div>






                </div>



            </section>









            {/* =====================================================
                PROMOTIONS
            ===================================================== */}



            <section className="container py-5">



                <div className="text-center mb-5">


                    <p className="text-danger fw-bold">

                        OFFRES SPÉCIALES

                    </p>


                    <h2 className="fw-bold">

                        Promotions du moment

                    </h2>


                </div>







                <div className="row g-4">





                    {promotions.map((product)=>(



                        <div

                            className="col-md-4"

                            key={product.id}

                        >




                            <div className="card shadow border-danger h-100">





                                <div className="position-relative">



                                    <img

                                        src={
                                            getImageUrl(
                                                product.image
                                            )
                                        }

                                        className="card-img-top"

                                        alt={product.name}

                                        style={{
                                            height:"250px",
                                            objectFit:"contain"
                                        }}

                                    />





                                    <span

                                        className="badge bg-danger position-absolute top-0 start-0 m-3"

                                    >

                                        -

                                        {
                                            product.promotionPercentage
                                        }

                                        %

                                    </span>





                                </div>






                                <div className="card-body">



                                    <h5>

                                        {product.name}

                                    </h5>






                                    <div>


                                        <span

                                            className="text-decoration-line-through text-muted me-2"

                                        >

                                            {
                                                product.price
                                            }

                                            DT


                                        </span>






                                        <strong className="text-danger">


                                            {
                                                (
                                                    product.price -
                                                    (
                                                        product.price *
                                                        product.promotionPercentage /
                                                        100
                                                    )

                                                ).toFixed(3)
                                            }

                                            DT


                                        </strong>




                                    </div>






                                    <button

                                        className="btn btn-danger mt-3"

                                        onClick={() =>
                                            navigate(
                                                `/product/${product.id}`
                                            )
                                        }


                                    >

                                        Profiter de l'offre

                                    </button>





                                </div>






                            </div>





                        </div>



                    ))}





                </div>





            </section>









            {/* =====================================================
                WHY CHOOSE US
            ===================================================== */}



            <section className="why-section">



                <div className="container">



                    <div className="text-center mb-5">


                        <h2 className="fw-bold">

                            Pourquoi choisir Ezzitouna ?

                        </h2>



                    </div>







                    <div className="row text-center">





                        <div className="col-md-3 mb-4">


                            <h1>
                                🚚
                            </h1>


                            <h5>

                                Livraison rapide

                            </h5>


                            <p>

                                Livraison partout en Tunisie.

                            </p>


                        </div>







                        <div className="col-md-3 mb-4">


                            <h1>
                                ⭐
                            </h1>


                            <h5>

                                Qualité garantie

                            </h5>


                            <p>

                                Produits sélectionnés
                                avec soin.

                            </p>


                        </div>








                        <div className="col-md-3 mb-4">


                            <h1>
                                🔒
                            </h1>


                            <h5>

                                Paiement sécurisé

                            </h5>


                            <p>

                                Commande simple
                                et fiable.

                            </p>


                        </div>








                        <div className="col-md-3 mb-4">


                            <h1>
                                🤝
                            </h1>


                            <h5>

                                Service client

                            </h5>


                            <p>

                                Assistance disponible.

                            </p>


                        </div>





                    </div>




                </div>



            </section>

            {/* =====================================================
                TESTIMONIALS
            ===================================================== */}


            <section className="container py-5">


                <div className="text-center mb-5">


                    <p className="text-success fw-bold">

                        AVIS CLIENTS

                    </p>



                    <h2 className="fw-bold">

                        Ce que nos clients disent

                    </h2>



                </div>






                <div className="row g-4">





                    <div className="col-md-4">


                        <div className="card shadow h-100 p-4 text-center">


                            <div className="text-warning fs-3">

                                ★★★★★

                            </div>



                            <p className="mt-3">

                                "Produits de très bonne qualité,
                                service rapide et professionnel."

                            </p>



                            <h6>

                                Ahmed

                            </h6>


                        </div>


                    </div>







                    <div className="col-md-4">


                        <div className="card shadow h-100 p-4 text-center">


                            <div className="text-warning fs-3">

                                ★★★★★

                            </div>



                            <p className="mt-3">

                                "Commande facile et livraison
                                très rapide."

                            </p>



                            <h6>

                                Sara

                            </h6>


                        </div>


                    </div>







                    <div className="col-md-4">


                        <div className="card shadow h-100 p-4 text-center">


                            <div className="text-warning fs-3">

                                ★★★★★

                            </div>



                            <p className="mt-3">

                                "Une entreprise fiable avec
                                des produits variés."

                            </p>



                            <h6>

                                Mohamed

                            </h6>


                        </div>


                    </div>






                </div>





            </section>









            {/* =====================================================
                GALLERY
            ===================================================== */}



            <section className="bg-light py-5">


                <div className="container">



                    <div className="text-center mb-5">


                        <h2 className="fw-bold">

                            Découvrez notre activité

                        </h2>



                        <p className="text-muted">

                            Nos produits, notre stock et notre savoir-faire.

                        </p>



                    </div>






                    <div className="row g-4">





                        <div className="col-md-4">


                            <img

                                src="/images/gallery1.jpg"

                                className="img-fluid rounded shadow"

                                alt="stock"

                            />


                        </div>







                        <div className="col-md-4">


                            <img

                                src="/images/gallery2.jpg"

                                className="img-fluid rounded shadow"

                                alt="produits"

                            />


                        </div>







                        <div className="col-md-4">


                            <img

                                src="/images/gallery3.jpg"

                                className="img-fluid rounded shadow"

                                alt="livraison"

                            />


                        </div>






                    </div>





                </div>



            </section>









            {/* =====================================================
                CONTACT SECTION
            ===================================================== */}



            <section className="container py-5">



                <div className="row align-items-center">





                    <div className="col-md-6">


                        <h2 className="fw-bold">

                            Contactez-nous

                        </h2>



                        <p>

                            Vous avez une question ?
                            Notre équipe est à votre disposition.

                        </p>




                        <p>

                            📞 Téléphone :
                            <strong>
                                {" "}22 123 456
                            </strong>

                        </p>




                        <p>

                            📧 Email :
                            <strong>
                                {" "}contact@ezzitouna.tn
                            </strong>

                        </p>




                        <p>

                            📍 Adresse :
                            <strong>
                                {" "}Tunisie
                            </strong>

                        </p>




                    </div>







                    <div className="col-md-6">


                        <div className="card shadow p-4">



                            <h5 className="mb-3">

                                Envoyer un message

                            </h5>





                            <input

                                className="form-control mb-3"

                                placeholder="Nom"

                            />





                            <input

                                className="form-control mb-3"

                                placeholder="Email"

                            />





                            <textarea

                                className="form-control mb-3"

                                rows="4"

                                placeholder="Votre message"

                            />






                            <button

                                className="btn btn-success"

                            >

                                Envoyer

                            </button>





                        </div>




                    </div>







                </div>





            </section>









            {/* =====================================================
                NEWSLETTER
            ===================================================== */}



            <section className="newsletter">



                <div className="container">


                    <h2>

                        Restez informé

                    </h2>


                    <p>

                        Recevez nos nouveautés et promotions.

                    </p>





                    <div className="row justify-content-center">



                        <div className="col-md-6">


                            <div className="input-group">


                                <input

                                    type="email"

                                    className="form-control"

                                    placeholder="Votre email"

                                />



                                <button

                                    className="btn btn-light"

                                >

                                    S'inscrire

                                </button>



                            </div>


                        </div>


                    </div>




                </div>




            </section>




             





        </div>

    );

}




export default Landing;