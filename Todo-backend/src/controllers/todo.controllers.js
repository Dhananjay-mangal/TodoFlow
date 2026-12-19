import mongoose from "mongoose";
import asyncHandler from "../utils/AsyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { Todo } from "../models/todo.models.js";

const ALLOWED_SORT_FIELDS = new Set(["createdAt", "updatedAt", "title", "completed"]);

const addTodo = asyncHandler(async (req, res) => {
    const { title, content = "", completed = false } = req.body;

    if (!title || String(title).trim() === "") {
        throw new ApiError(400, "Todo title is required");
    }

    const trimmedTitle = String(title).trim();

    const existedTodo = await Todo.findOne({
        $and: [{ title: trimmedTitle }, { createdBy: req.user._id }]
    });

    if (existedTodo) {
        throw new ApiError(409, "Todo with this title and owner already exists");
    }

    const todo = await Todo.create({
        title: trimmedTitle,
        content: typeof content === "string" ? content.trim() : "",
        completed: Boolean(completed),
        createdBy: req.user._id
    });

    if (!todo) {
        throw new ApiError(500, "Something went wrong while creating todo");
    }

    return res.status(201).json(
        new ApiResponse(201, todo, "Todo created successfully!!")
    );
});

const deleteTodo = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!id || !mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Valid Todo id is required");
    }

    const todo = await Todo.findOne({
        $and: [{ _id: id }, { createdBy: req.user._id }]
    });

    if (!todo) {
        throw new ApiError(404, "Todo not found");
    }

    await Todo.findByIdAndDelete(id);

    return res.status(200).json(
        new ApiResponse(200, {}, "Todo deleted successfully!!")
    );
});

const updateTodo = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { content, title, completed } = req.body;

    if (!id || !mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Valid Todo id is required");
    }

    const todo = await Todo.findOne({
        $and: [{ _id: id }, { createdBy: req.user._id }]
    });

    if (!todo) {
        throw new ApiError(404, "Todo not found");
    }

    if (title !== undefined) {
        if (String(title).trim() === "") {
            throw new ApiError(400, "Todo title cannot be empty");
        }
        todo.title = String(title).trim();
    }
    if (content !== undefined) todo.content = content;
    if (completed !== undefined) todo.completed = Boolean(completed);

    const updatedTodo = await todo.save({ validateBeforeSave: false });

    if (!updatedTodo) {
        throw new ApiError(500, "Something went wrong while updating todo");
    }

    return res.status(200).json(
        new ApiResponse(200, updatedTodo, "Todo updated successfully!!")
    );
});

const getAllTodos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 50, sortBy = "createdAt", completed = "", sortType = "desc" } = req.query;

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const safeSortBy = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : "createdAt";

    const matchStage = {
        createdBy: req.user._id
    };

    if (completed === "true" || completed === "false") {
        matchStage.completed = completed === "true";
    }

    const todos = await Todo.aggregate([
        {
            $match: matchStage
        },
        {
            $project: {
                title: 1,
                content: 1,
                completed: 1,
                createdAt: 1
            }
        },
        {
            $sort: {
                [safeSortBy]: sortType === "asc" ? 1 : -1
            }
        },
        {
            $skip: (safePage - 1) * safeLimit
        },
        {
            $limit: safeLimit
        }
    ]);

    return res.status(200).json(
        new ApiResponse(200, todos, "Todos fetched successfully")
    );
});

const searchTodo = asyncHandler(async (req, res) => {
    let { search = "", page = 1, limit = 50, sortType = "desc" } = req.query;

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const matchStage = {
        createdBy: req.user._id
    };

    if (String(search).trim() !== "") {
        const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        matchStage.$or = [
            { title: { $regex: escaped, $options: "i" } },
            { content: { $regex: escaped, $options: "i" } }
        ];
    }

    const todos = await Todo.aggregate([
        {
            $match: matchStage
        },
        {
            $project: {
                title: 1,
                content: 1,
                completed: 1,
                createdAt: 1
            }
        },
        {
            $sort: {
                createdAt: sortType === "asc" ? 1 : -1
            }
        },
        {
            $skip: skip
        },
        {
            $limit: safeLimit
        }
    ]);

    return res.status(200).json(
        new ApiResponse(200, todos, "Search results fetched successfully")
    );
});

export { addTodo, deleteTodo, updateTodo, getAllTodos, searchTodo };
