import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useCart } from "../../context/CartContext";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import "./Collection.css";


function Collection() {


    const navigate = useNavigate();

    const { addToCart } = useCart();


    const [products,setProducts] = useState([]);

    const [categories,setCategories] = useState([]);


    const [loading,setLoading] = useState(true);

    const [error,setError] = useState("");


    const [search,setSearch] = useState("");

    const [category,setCategory] = useState("ALL");

    const [sort,setSort] = useState("default");


    const [favorites,setFavorites] = useState([]);


    const [currentPage,setCurrentPage] = useState(1);


    const productsPerPage = 6;



    useEffect(()=>{

        loadProducts();
        loadCategories();

    },[]);



    useEffect(()=>{

        setCurrentPage(1);

    },[search,category,sort]);




    const loadProducts = async()=>{


        try{

            setLoading(true);

            const response =
            await api.get("/products");


            setProducts(response.data);


        }catch(error){

            setError(
                "Impossible de charger les produits"
            );

        }finally{

            setLoading(false);

        }

    };





    const loadCategories = async()=>{


        try{


            const response =
            await api.get("/categories");


            setCategories(response.data);


        }catch(error){

            console.log(error);

        }


    };






    const toggleFavorite=(id)=>{


        if(favorites.includes(id)){


            setFavorites(
                favorites.filter(
                    item=>item!==id
                )
            );


        }else{


            setFavorites([
                ...favorites,
                id
            ]);


        }


    };







    const filteredProducts = [...products]

    .filter(product=>{


        const matchName =
        product.name
        ?.toLowerCase()
        .includes(
            search.toLowerCase()
        );



        const matchCategory =

        category==="ALL"

        ||

        product.category?.id?.toString()
        ===category;



        return matchName && matchCategory;


    })



    .sort((a,b)=>{


        switch(sort){


            case "priceAsc":
                return a.price-b.price;


            case "priceDesc":
                return b.price-a.price;


            case "nameAsc":
                return a.name.localeCompare(b.name);


            case "nameDesc":
                return b.name.localeCompare(a.name);


            default:
                return 0;

        }


    });







    const totalPages =
    Math.ceil(
        filteredProducts.length /
        productsPerPage
    );



    const indexLast =
    currentPage * productsPerPage;



    const indexFirst =
    indexLast-productsPerPage;



    const currentProducts =
    filteredProducts.slice(
        indexFirst,
        indexLast
    );







return (

<div>


<ToastContainer position="top-right"/>





{/* HERO */}

<section className="collection-hero">


<div className="container">


<div className="row">


<div className="col-lg-8">


<h1>

Notre Collection

</h1>


<p>

Découvrez les produits Ezzitouna Commercial,
une sélection de qualité adaptée aux professionnels
et aux particuliers.

</p>



<button

className="btn btn-dark"

onClick={()=>{

document
.getElementById("products")
.scrollIntoView({
behavior:"smooth"
});

}}

>

Explorer les produits

</button>



</div>


</div>


</div>


</section>







{/* PANIER */}


<div className="container mt-4 text-end">


<button

className="btn btn-success"

onClick={()=>navigate("/cart")}

>

🛒 Voir mon panier

</button>


</div>








{
loading &&


<div className="text-center mt-5">


<div className="spinner-border text-success">

</div>


<p>

Chargement...

</p>


</div>


}







{
error &&


<div className="container mt-4">


<div className="alert alert-danger">

{error}

</div>


</div>


}









{

!loading &&


<div className="container mt-5">





{/* FILTRES */}


<div className="row g-3 mb-4">


<div className="col-md-4">


<input

className="form-control"

placeholder="🔎 Rechercher..."

value={search}

onChange={(e)=>
setSearch(e.target.value)
}

/>


</div>





<div className="col-md-4">


<select

className="form-select"

value={category}

onChange={(e)=>
setCategory(e.target.value)
}

>


<option value="ALL">

Toutes les catégories

</option>


{

categories.map(cat=>(


<option

key={cat.id}

value={cat.id}

>

{cat.name}

</option>


))


}


</select>


</div>






<div className="col-md-4">


<select

className="form-select"

value={sort}

onChange={(e)=>
setSort(e.target.value)
}

>


<option value="default">

Trier par

</option>


<option value="priceAsc">

Prix croissant

</option>


<option value="priceDesc">

Prix décroissant

</option>


<option value="nameAsc">

Nom A-Z

</option>


<option value="nameDesc">

Nom Z-A

</option>


</select>


</div>


</div>







<h5 className="mb-4">

{filteredProducts.length} produit(s)

</h5>







{/* PRODUITS */}


<div id="products" className="row">



{

currentProducts.map(product=>(


<div

className="col-lg-4 col-md-6 mb-4"

key={product.id}

>


<div className="card shadow-sm h-100 border-0 product-card">



<img

src={
product.image
?
`http://localhost:8081/products/images/${product.image}`
:
"/no-image.png"
}

className="card-img-top"

height="250"

style={{
objectFit:"cover"
}}

alt={product.name}

/>





<div className="card-body d-flex flex-column">


<div className="d-flex justify-content-between">


<h5>

{product.name}

</h5>



<button

className="btn btn-light"

onClick={()=>
toggleFavorite(product.id)
}

>

{

favorites.includes(product.id)
?
"❤️"
:
"🤍"

}


</button>


</div>





<p>

{product.description}

</p>




<h5 className="text-success">

{product.price} DT

</h5>





{

product.quantity>0

?

<p className="text-success">

Disponible ({product.quantity})

</p>

:

<p className="text-danger">

Rupture de stock

</p>

}





<div className="mt-auto">


<button

className="btn btn-success me-2"

onClick={()=>
navigate(`/product/${product.id}`)
}

>

Voir détails

</button>





<button

className="btn btn-outline-success"

disabled={product.quantity<=0}

onClick={()=>{

addToCart(product);

toast.success(
"Produit ajouté au panier"
);

}}

>

Ajouter

</button>


</div>



</div>


</div>


</div>


))


}



</div>







{/* PAGINATION */}


{

totalPages>1 &&


<div className="d-flex justify-content-center gap-2 mb-5">


<button

className="btn btn-outline-success"

disabled={currentPage===1}

onClick={()=>
setCurrentPage(currentPage-1)
}

>

◀

</button>



{

Array.from(
{length:totalPages},
(_,index)=>(


<button

key={index}

className={
currentPage===index+1
?
"btn btn-success"
:
"btn btn-outline-success"
}

onClick={()=>
setCurrentPage(index+1)
}

>

{index+1}

</button>


))


}




<button

className="btn btn-outline-success"

disabled={currentPage===totalPages}

onClick={()=>
setCurrentPage(currentPage+1)
}

>

▶

</button>


</div>


}




</div>


}


</div>


);


}


export default Collection;