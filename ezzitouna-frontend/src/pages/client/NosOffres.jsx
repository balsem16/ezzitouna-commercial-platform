import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import "./NosOffres.css";


function NosOffres() {


    const navigate = useNavigate();


    const [products,setProducts] = useState([]);

    const [loading,setLoading] = useState(true);

    const [error,setError] = useState("");





    useEffect(()=>{

        loadPromotions();

    },[]);





    const loadPromotions = async()=>{


        try{


            setLoading(true);

            setError("");


            const response =
            await api.get("/products/promotions");


            setProducts(response.data);



        }catch(error){


            console.error(
                "Erreur chargement promotions",
                error
            );


            setError(
                "Impossible de charger les offres."
            );


        }finally{


            setLoading(false);


        }


    };







    const getPromotionPrice=(product)=>{


        if(
            product.promotionPrice !== null &&
            product.promotionPrice !== undefined
        ){

            return Number(
                product.promotionPrice
            ).toFixed(2);

        }




        if(
            product.price !== null &&
            product.price !== undefined &&
            product.promotionPercentage !== null &&
            product.promotionPercentage !== undefined
        ){


            const price =
            Number(product.price);


            const percentage =
            Number(product.promotionPercentage);



            const result =
            price -
            (
                price *
                percentage /
                100
            );



            return result.toFixed(2);


        }



        return Number(
            product.price || 0
        ).toFixed(2);


    };







    const getImageUrl=(image)=>{


        if(!image){

            return "/images/product-placeholder.jpg";

        }


        return `${api.defaults.baseURL}/products/images/${image}`;


    };








    const openProductDetails=(id)=>{


        navigate(
            `/product/${id}`
        );


    };









    return (


<div className="nos-offres-page">






{/* =========================
        HERO
========================= */}



<section className="offers-hero">


<div className="container">


<div className="row align-items-center">


<div className="col-lg-8">



<p className="offers-small-title">

EZZITOUNA COMMERCIAL

</p>




<h1>

Nos Offres

</h1>




<p>

Découvrez nos promotions exclusives
et profitez des meilleurs prix sur
une sélection de produits Ezzitouna.

</p>





<button

className="btn btn-dark mt-3"

onClick={()=>{


document
.getElementById("offers-products")
.scrollIntoView({

behavior:"smooth"

});


}}

>


Découvrir les offres


</button>




</div>


</div>


</div>


</section>









{/* =========================
 PRODUCTS
========================= */}



<section

id="offers-products"

className="offers-section"

>


<div className="container">








<div className="offers-title">


<span>

NOS OFFRES

</span>



<h2>

Promotions du moment

</h2>



<p>

Découvrez nos produits actuellement
en promotion.

</p>



</div>









{
loading &&


<div className="offers-message">


<div

className="spinner-border text-success"

>


</div>


<p>

Chargement des offres...

</p>


</div>


}








{
!loading && error &&


<div className="offers-message">


<div className="alert alert-danger">

{error}

</div>


</div>


}









{
!loading &&
!error &&
products.length===0 &&



<div className="offers-empty">


<div className="empty-icon">

%

</div>



<h3>

Aucune offre disponible

</h3>



<p>

Revenez bientôt pour découvrir
nos prochaines promotions.

</p>


</div>



}









{
!loading &&
!error &&
products.length>0 &&


<div className="row g-4">


{

products.map(product=>(


<div

className="col-12 col-sm-6 col-lg-4 col-xl-3"

key={product.id}

>


<div className="offer-card">





<div className="offer-image-container">


<img


src={getImageUrl(product.image)}

alt={product.name}

className="offer-image"



onError={(e)=>{


if(!e.target.dataset.fallback){


e.target.dataset.fallback="true";


e.target.src =
"/images/product-placeholder.jpg";


}


}}


/>



<div className="discount-badge">


-

{product.promotionPercentage}

%


</div>



</div>








<div className="offer-content">






{
product.category &&


<span className="offer-category">


{product.category.name}


</span>

}







<h3 className="offer-product-name">


{product.name}


</h3>








{
product.reference &&


<p className="offer-reference">


Réf. {product.reference}


</p>

}








<div className="offer-prices">



<span className="old-price">


{
Number(
product.price || 0
).toFixed(2)

}

DT


</span>




<span className="new-price">


{
getPromotionPrice(product)

}

DT


</span>



</div>








<div className="saving-text">


Vous économisez


{" "}


{

(
Number(product.price || 0)

-

Number(
getPromotionPrice(product)
)

).toFixed(2)


}

DT


</div>









<button


className="offer-button"


onClick={()=>


openProductDetails(
product.id
)

}


>


<span>

Voir le produit

</span>



<span>

→

</span>


</button>







</div>






</div>



</div>



))


}


</div>



}





</div>



</section>






</div>


);


}



export default NosOffres;