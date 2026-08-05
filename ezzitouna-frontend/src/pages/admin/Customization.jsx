import { useEffect, useState } from "react";
import api from "../../api/axios";

function Customization() {
    const [customization, setCustomization] = useState({
    logo: "",
    banner: "",
    primaryColor: "",
    footer: "",
    facebook: "",
    instagram: "",
    linkedin: "",
    youtube: "",
    whatsapp: "",
    address: "",
    phone: "",
    email: "",
    googleMap: ""
});

    const [logoFile, setLogoFile] = useState(null);
    const [bannerFile, setBannerFile] = useState(null);

    const [id, setId] = useState(null);


    // =========================
    // LOAD CUSTOMIZATION
    // =========================
    useEffect(() => {
        loadCustomization();
    }, []);


    const loadCustomization = async () => {

        try {

            const response = await api.get("/customization");

            console.log("==================================");
            console.log("CUSTOMIZATION RESPONSE");
            console.log(response.data);
            console.log("ID =", response.data?.id);
            console.log("==================================");

            if (response.data) {

                setId(response.data.id);

                setCustomization({
                    logo: response.data.logo || "",
                    banner: response.data.banner || "",
                    primaryColor: response.data.primaryColor || "",
                    footer: response.data.footer || "",
                    facebook: response.data.facebook || "",
                    instagram: response.data.instagram || "",
                    linkedin: response.data.linkedin || "",
                    youtube: response.data.youtube || "",
                    whatsapp: response.data.whatsapp || "",
                    address: response.data.address || "",
                    phone: response.data.phone || "",
                    email: response.data.email || "",
                    googleMap: response.data.googleMap || ""
                });

            }

        } catch (error) {

            console.log("========== ERROR ==========");

            if (error.response) {

                console.log("STATUS :", error.response.status);
                console.log("DATA :", error.response.data);

            } else {

                console.log(error);

            }

        }

    };


    // =========================
    // HANDLE INPUT CHANGE
    // =========================
    const handleChange = (e) => {

        setCustomization({
            ...customization,
            [e.target.name]: e.target.value
        });

    };


    // =========================
    // UPLOAD LOGO
    // =========================
    const uploadLogo = async () => {

        if (!logoFile) {

            return customization.logo;

        }

        const formData = new FormData();

        formData.append("file", logoFile);

        const response = await api.post(
            "/customization/upload-logo",
            formData
        );

        return response.data;

    };


    // =========================
    // UPLOAD BANNER
    // =========================
    const uploadBanner = async () => {

        if (!bannerFile) {

            return customization.banner;

        }

        const formData = new FormData();

        formData.append("file", bannerFile);

        const response = await api.post(
            "/customization/upload-banner",
            formData
        );

        return response.data;

    };


    // =========================
    // SAVE CUSTOMIZATION
    // =========================
    const saveCustomization = async () => {

        console.log("ID BEFORE SAVE =", id);

        if (!id) {

            alert("Customization configuration not found");

            return;

        }

        try {

            // Upload logo
            const logoName = await uploadLogo();


            // Upload banner
            const bannerName = await uploadBanner();


            // Update customization
            await api.put(
                `/customization/${id}`,
                {
                    logo: logoName,
                    banner: bannerName,
                    primaryColor: customization.primaryColor,
                    footer: customization.footer,
                    facebook: customization.facebook,
                    instagram: customization.instagram,
                    linkedin: customization.linkedin,
                    youtube: customization.youtube,
                    whatsapp: customization.whatsapp,
                    address: customization.address,
                    phone: customization.phone,
                    email: customization.email,
                    googleMap: customization.googleMap  

                }
            );


            alert(
                "Customization updated successfully"
            );


            // Reset selected files
            setLogoFile(null);
            setBannerFile(null);


            // Reload data
            loadCustomization();


        } catch (error) {

            console.log(error);

            if (error.response) {

                console.log(
                    "STATUS :",
                    error.response.status
                );

                console.log(
                    "DATA :",
                    error.response.data
                );

                alert(
                    error.response.data.message ||
                    "Error updating customization"
                );

            } else {

                alert("Server error");

            }

        }

    };


    return (

        <div>

            <h2 className="mb-4">
                Website Customization
            </h2>


            <div className="card p-4">


                {/* =========================
                    LOGO
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Logo
                    </label>

                    <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={(e) => {

                            setLogoFile(
                                e.target.files[0]
                            );

                        }}
                    />

                </div>


                {/* =========================
                    BANNER
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Banner
                    </label>

                    <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={(e) => {

                            setBannerFile(
                                e.target.files[0]
                            );

                        }}
                    />

                </div>


                {/* =========================
                    PRIMARY COLOR
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Primary Color
                    </label>

                    <input
                        type="color"
                        className="form-control form-control-color"
                        name="primaryColor"
                        value={
                            customization.primaryColor ||
                            "#000000"
                        }
                        onChange={handleChange}
                    />

                </div>


                {/* =========================
                    FOOTER
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Footer
                    </label>

                    <textarea
                        className="form-control"
                        rows="4"
                        name="footer"
                        value={customization.footer}
                        onChange={handleChange}
                    />

                </div>


                {/* =========================
                    FACEBOOK
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Facebook
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="facebook"
                        value={customization.facebook}
                        onChange={handleChange}
                    />

                </div>


                {/* =========================
                    INSTAGRAM
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        Instagram
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="instagram"
                        value={customization.instagram}
                        onChange={handleChange}
                    />

                </div>


                {/* =========================
                    LINKEDIN
                ========================= */}

                <div className="mb-3">

                    <label className="form-label">
                        LinkedIn
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="linkedin"
                        value={customization.linkedin}
                        onChange={handleChange}
                    />

                </div>
                
                <div className="mb-3">
                    <label className="form-label">
                        YouTube
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="youtube"
                        value={customization.youtube}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">
                        WhatsApp
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="whatsapp"
                        value={customization.whatsapp}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">
                        Adresse
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="address"
                        value={customization.address}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">
                        Téléphone
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="phone"
                        value={customization.phone}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">
                        Email
                    </label>

                    <input
                        type="email"
                        className="form-control"
                        name="email"
                        value={customization.email}
                        onChange={handleChange}
                    />
                </div>

                <div className="mb-3">
                    <label className="form-label">
                        Google Maps (Embed URL)
                    </label>

                    <textarea
                        className="form-control"
                        rows="3"
                        name="googleMap"
                        value={customization.googleMap}
                        onChange={handleChange}
                    />
                </div>

                {/* =========================
                    SAVE
                ========================= */}

                <button
                    className="btn btn-success"
                    onClick={saveCustomization}
                >
                    Save Changes
                </button>


            </div>

        </div>

    );
}

export default Customization;