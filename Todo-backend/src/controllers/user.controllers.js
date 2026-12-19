import fs from "fs";
import asyncHandler from "../utils/AsyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { User } from "../models/user.models.js";
import uploadOnCloudinary from "../utils/cloudinary.js";

const removeTempFiles = (...paths) => {
    for (const filePath of paths) {
        if (filePath && fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
            } catch {
                // Ignore temp cleanup failure
            }
        }
    }
};

const getCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
});

const generateAccessAndRefreshToken = async function (userId) {
    try {
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating the access and refresh token");
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { fullName, email, password, username } = req.body;
    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if ([fullName, email, password, username].some((field) => !field || String(field).trim() === "")) {
        removeTempFiles(avatarLocalPath, coverImageLocalPath);
        throw new ApiError(400, "All fields are required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existedUser = await User.findOne({
        $or: [{ username: normalizedUsername }, { email: normalizedEmail }]
    });

    if (existedUser) {
        removeTempFiles(avatarLocalPath, coverImageLocalPath);
        throw new ApiError(409, "User with email or username already exists");
    }

    if (!avatarLocalPath) {
        removeTempFiles(coverImageLocalPath);
        throw new ApiError(400, "Avatar image is required");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = coverImageLocalPath ? await uploadOnCloudinary(coverImageLocalPath) : null;

    if (!avatar) {
        throw new ApiError(500, "Failed to upload avatar image");
    }

    const user = await User.create({
        fullName: fullName.trim(),
        avatar: avatar.secure_url || avatar.url,
        email: normalizedEmail,
        coverImage: coverImage?.secure_url || coverImage?.url || "",
        password,
        username: normalizedUsername
    });

    const createdUser = await User.findById(user._id).select("-password -refreshToken");

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while creating user");
    }

    return res.status(201).json(
        new ApiResponse(201, createdUser, "User registered successfully!!")
    );
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password, username } = req.body;

    if ((!email || !email.trim()) && (!username || !username.trim())) {
        throw new ApiError(400, "Username or Email required");
    }

    if (!password) {
        throw new ApiError(400, "Password is required");
    }

    const query = [];
    if (username && username.trim()) {
        query.push({ username: username.trim().toLowerCase() });
    }
    if (email && email.trim()) {
        query.push({ email: email.trim().toLowerCase() });
    }

    const user = await User.findOne({ $or: query });

    if (!user) {
        throw new ApiError(404, "User not exists, Register now!!");
    }

    const validatePassword = await user.isPasswordCorrect(password);

    if (!validatePassword) {
        throw new ApiError(401, "Invalid User credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    const options = getCookieOptions();

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken
                },
                "User Logged In Successfully!!"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user?._id,
        {
            $unset: {
                refreshToken: 1
            }
        },
        {
            new: true
        }
    );

    const options = getCookieOptions();

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new ApiResponse(
                200,
                {},
                "User LoggedOut Successfully!!"
            )
        );
});

export { registerUser, loginUser, logoutUser };
