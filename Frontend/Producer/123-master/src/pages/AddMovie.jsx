import { toast } from "react-toastify";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../auth/AuthContext";
import axios from "axios";
import { useParams } from "react-router-dom";
import { useEffect } from "react";

export default function AddMovie() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { id } = useParams(); // movie_id (edit mode if exists)
const isEditMode = Boolean(id);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    imdbID: "",
    type: [],
    title: "",
    description: "",
    directors: "",
    writers: "",
    genres: "",
    release_date: "",
    duration: "",
  });

  const [mainImage, setMainImage] = useState(null);
  const [bannerImage, setBannerImage] = useState(null);
  const [mainPreview, setMainPreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);

  const mainImageRef = useRef(null);
  const bannerImageRef = useRef(null);

  /* ---------------- handlers ---------------- */

  useEffect(() => {
  if (!isEditMode) return;

  const fetchMovie = async () => {
    try {
      const res = await axios.get(
        `http://127.0.0.1:8080/movies/movie_details/${id}`
      );

      const m = res.data;

      setFormData({
        imdbID: m.imdbID,
        type: m.type,
        title: m.title,
        description: m.description,
        directors: m.directors.join(","),
        writers: m.writers.join(","),
        genres: m.genres.join(","),
        release_date: m.release_date.split("T")[0],
        duration: m.duration,
      });

      // Show existing images as preview
      setMainPreview(m.image1);
      setBannerPreview(m.image2);
    } catch (err) {
      toast.error("Failed to load movie");
      navigate("/dashboard");
    }
  };

  fetchMovie();
}, [id]);


  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "type") {
      let updatedTypes = [...formData.type];
      if (checked) {
        updatedTypes.push(value);
      } else {
        updatedTypes = updatedTypes.filter((t) => t !== value);
      }
      setFormData({ ...formData, type: updatedTypes });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const previewImage = (file, setFile, setPreview) => {
    if (!file) return;
    setFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  if (isSubmitting) return;
  setIsSubmitting(true);

  const fd = new FormData();

  // Append form data
  Object.entries(formData).forEach(([key, value]) => {
    if (key === "release_date" && value) {
      fd.append(key, new Date(value).toISOString());
    } else if (key === "type" && Array.isArray(value)) {
      fd.append(key, JSON.stringify(value));
    } else if (value !== null && value !== undefined && value !== "") {
      fd.append(key, value);
    }
  });

  // Append user_id if creating new movie
  if (!isEditMode && user?.id) {
    fd.append("user_id", user.id);
  }

  // Append images if they exist
  if (mainImage) fd.append("image1", mainImage);
  if (bannerImage) fd.append("image2", bannerImage);

  try {
    if (isEditMode) {
      await axios.put(
        `http://127.0.0.1:8080/moviesupdate/${id}`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      toast.success("Movie updated successfully");
    } else {
      await axios.post("http://127.0.0.1:8080/movies", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast.success("Movie created successfully");
    }
    setTimeout(() => navigate("/dashboard"), 1500);
  } catch (err) {
    // Log the full error for debugging
    console.error(err);
    let msg = err.response?.data?.detail || "Failed";
    if (typeof msg !== "string") msg = JSON.stringify(msg);
    toast.error(msg);
  } finally {
    setIsSubmitting(false);
  }
};

  /* ---------------- UI ---------------- */

  return (
    <div className="min-h-screen flex flex-col bg-gray-900 relative">
      {/* Background */}
      <div
        className="fixed inset-0 bg-cover bg-center -z-10"
        style={{ backgroundImage: "url('/producer.avif')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-amber-950/60 via-orange-950/70 to-amber-900/80"></div>
      </div>

      <Navbar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
      <Sidebar isOpen={isSidebarOpen} />

      <main className="flex-1 p-6">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-6">
            {isEditMode ? "Edit Movie" : "Add New Movie"}
          </h1>


          <div className="bg-gray-800 rounded-2xl p-8 border border-gray-700 shadow-xl">
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Images */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main */}
                <div onClick={() => mainImageRef.current.click()}
                  className="h-40 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer overflow-hidden">
                  {mainPreview ? (
                    <img src={mainPreview} className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full flex items-center justify-center text-amber-300">
                      Upload Main Image
                    </div>
                  )}
                </div>
                <input hidden ref={mainImageRef} type="file" accept="image/*"
                  onChange={(e) => previewImage(e.target.files[0], setMainImage, setMainPreview)} />

                {/* Banner */}
                <div onClick={() => bannerImageRef.current.click()}
                  className="lg:col-span-2 h-40 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer overflow-hidden">
                  {bannerPreview ? (
                    <img src={bannerPreview} className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full flex items-center justify-center text-amber-300">
                      Upload Banner Image
                    </div>
                  )}
                </div>
                <input hidden ref={bannerImageRef} type="file" accept="image/*"
                  onChange={(e) => previewImage(e.target.files[0], setBannerImage, setBannerPreview)} />
              </div>


              {/* Movie Type Checkboxes */}
              <div className="mb-4">
                <label className="block text-amber-100 font-semibold mb-2">Movie Type</label>
                <div className="flex gap-6">
                  {[
                    { label: "Movies", value: "movie" },
                    { label: "TV Series", value: "tv_series" },
                    { label: "Animes", value: "anime" },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center gap-2 text-amber-300/70">
                      <input
                        type="checkbox"
                        name="type"
                        value={opt.value}
                        checked={formData.type.includes(opt.value)}
                        onChange={handleChange}
                        className="accent-amber-600 focus:accent-amber-500 border-amber-700/50 focus:border-amber-500 bg-gray-900 border-gray-700 rounded"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* ImdbID Input */}
              <input
                name="imdbID"
                placeholder="Itmb ID"
                value={formData.imdbID}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-gray-700 border-b-2 border-amber-700 text-white focus:border-amber-500"
              />

              {/* Other Inputs */}
              {["title", "genres", "writers", "directors"].map((name) => (
                <input
                  key={name}
                  name={name}
                  placeholder={name.charAt(0).toUpperCase() + name.slice(1).replace("ID", " ID")}
                  value={formData[name]}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-gray-700 border-b-2 border-amber-700 text-white focus:border-amber-500"
                  // Removed light placeholder color
                />
              ))}


              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                className="w-full px-4 py-3 bg-gray-700 border-2 border-amber-700 rounded-lg text-white focus:border-amber-500"
                placeholder="Description"
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-amber-100 text-sm mb-2">Duration (HH:MM)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      name="durationHours"
                      placeholder="HH"
                      value={formData.duration.split(':')[0] || ''}
                      onChange={(e) => {
                        const hours = e.target.value.padStart(2, '0') || '00';
                        const minutes = formData.duration.split(':')[1] || '00';
                        setFormData({...formData, duration: `${hours}:${minutes}`});
                      }}
                      min="0"
                      max="23"
                      className="w-20 px-3 py-3 bg-gray-700 border-b-2 border-amber-700 text-white text-center focus:border-amber-500"
                    />
                    <span className="flex items-center text-white text-xl">:</span>
                    <input
                      type="number"
                      name="durationMinutes"
                      placeholder="MM"
                      value={formData.duration.split(':')[1] || ''}
                      onChange={(e) => {
                        const hours = formData.duration.split(':')[0] || '00';
                        const minutes = e.target.value.padStart(2, '0') || '00';
                        setFormData({...formData, duration: `${hours}:${minutes}`});
                      }}
                      min="0"
                      max="59"
                      className="w-20 px-3 py-3 bg-gray-700 border-b-2 border-amber-700 text-white text-center focus:border-amber-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-amber-100 text-sm mb-2">Release Date</label>
                  <input
                    type="date"
                    name="release_date"
                    value={formData.release_date}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-gray-700 border-b-2 border-amber-700 text-white focus:border-amber-500"
                    placeholder="Release Date"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg border border-amber-700/50 hover:from-amber-500 hover:to-orange-500 hover:text-amber-600 hover:border-amber-600 focus:border-amber-500 shadow-lg"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Saving..."
                    : isEditMode
                      ? "Update Movie"
                      : "Save Movie"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-6 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 hover:bg-gray-800 hover:text-amber-600 hover:border-amber-600"
                >
                  Cancel
                </button>
              </div>

            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
